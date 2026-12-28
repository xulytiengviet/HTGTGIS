import cv2
import numpy as np
import easyocr
import re
from typing import List, Tuple, Optional, Dict

class LicensePlateDetector:
    """
    Nhận diện biển số xe Việt Nam bằng OpenCV + EasyOCR
    Pipeline: Ảnh → Tiền xử lý → Tìm vùng biển (contour/edge) → Crop → OCR → Sửa bằng luật
    """
    
    def __init__(self):
        """Khởi tạo EasyOCR reader"""
        print("khởi tạo EasyOCR...")
        self.reader = easyocr.Reader(['en'], gpu=False, verbose=False)
        print("EasyOCR Ready!")
        
        # Luật biển số Việt Nam
        self.province_codes = [
            # Các tỉnh thành
            '11', '12', '13', '14', '15', '16', '17', '18', '19',  # Hà Nội, các tỉnh phía Bắc
            '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39',
            '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59',
            '60', '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75', '76', '77', '78', '79',
            '80', '81', '82', '83', '84', '85', '86', '87', '88', '89', '90', '91', '92', '93', '94', '95', '96', '97', '98', '99'
        ]
        
        # Ký tự thường bị nhầm lẫn
        self.confusable_chars = {
            '0': 'O', 'O': '0',
            '1': 'I', 'I': '1', 
            '5': 'S', 'S': '5',
            '8': 'B', 'B': '8',
            'D': '0', 'Q': '0',
            'Z': '2', '2': 'Z',
        }
    
    def preprocess_image(self, image: np.ndarray) -> np.ndarray:
        """
        Tiền xử lý ảnh để tăng chất lượng phát hiện biển số
        """
        # Resize nếu ảnh quá lớn (giảm thời gian xử lý)
        height, width = image.shape[:2]
        max_width = 1920
        if width > max_width:
            scale = max_width / width
            image = cv2.resize(image, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
        
        return image
    
    def find_license_plate_regions(self, image: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Tìm các vùng có thể là biển số xe bằng contour detection
        """
        # Chuyển sang ảnh xám
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Tăng độ tương phản
        gray = cv2.equalizeHist(gray)
        
        # Bilateral filter - giảm nhiễu nhưng giữ cạnh sắc nét
        blurred = cv2.bilateralFilter(gray, 11, 17, 17)
        
        # Phát hiện cạnh bằng Canny
        edged = cv2.Canny(blurred, 30, 200)
        
        # Morphological closing để kết nối các cạnh gần nhau
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
        closed = cv2.morphologyEx(edged, cv2.MORPH_CLOSE, kernel)
        
        # Tìm contours
        contours, _ = cv2.findContours(closed, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        
        # Sắp xếp theo diện tích (lớn nhất trước)
        contours = sorted(contours, key=cv2.contourArea, reverse=True)[:30]
        
        plate_candidates = []
        
        for contour in contours:
            # Lấy bounding box
            x, y, w, h = cv2.boundingRect(contour)
            
            # Tính các đặc trưng
            aspect_ratio = w / float(h)
            area = w * h
            
            # Lọc theo tiêu chí biển số:
            # 1. Tỷ lệ khung hình: 1.5 - 5.5 (biển xe máy thường 1.5-2.5, ô tô 2.0-5.0)
            # 2. Diện tích tối thiểu: 2000 pixels
            # 3. Kích thước tối thiểu: w >= 80, h >= 20
            if (1.5 <= aspect_ratio <= 5.5 and 
                area > 2000 and 
                w >= 80 and h >= 20 and
                w < image.shape[1] * 0.9 and h < image.shape[0] * 0.9):
                
                # Tính độ "chữ nhật" của contour
                perimeter = cv2.arcLength(contour, True)
                approx = cv2.approxPolyDP(contour, 0.02 * perimeter, True)
                
                # Ưu tiên các hình 4 cạnh (hình chữ nhật)
                if len(approx) >= 4:
                    plate_candidates.append((x, y, w, h, area))
        
        # Loại bỏ các vùng trùng lặp (non-maximum suppression đơn giản)
        plate_candidates = self._non_max_suppression(plate_candidates)
        
        return [(x, y, w, h) for x, y, w, h, _ in plate_candidates]
    
    def _non_max_suppression(self, boxes: List[Tuple], overlap_threshold: float = 0.5) -> List[Tuple]:
        """
        Loại bỏ các bounding box trùng lặp
        """
        if len(boxes) == 0:
            return []
        
        # Sắp xếp theo diện tích (lớn nhất trước)
        boxes = sorted(boxes, key=lambda x: x[4], reverse=True)
        
        selected = []
        
        for box in boxes:
            x1, y1, w1, h1, _ = box
            
            # Kiểm tra xem có trùng với box nào đã chọn không
            is_overlap = False
            for sel_box in selected:
                x2, y2, w2, h2, _ = sel_box
                
                # Tính IoU (Intersection over Union)
                x_overlap = max(0, min(x1 + w1, x2 + w2) - max(x1, x2))
                y_overlap = max(0, min(y1 + h1, y2 + h2) - max(y1, y2))
                intersection = x_overlap * y_overlap
                
                union = w1 * h1 + w2 * h2 - intersection
                iou = intersection / union if union > 0 else 0
                
                if iou > overlap_threshold:
                    is_overlap = True
                    break
            
            if not is_overlap:
                selected.append(box)
        
        return selected
    
    def preprocess_plate_for_ocr(self, plate_img: np.ndarray) -> np.ndarray:
        """
        Tiền xử lý vùng biển số trước khi đưa vào OCR
        """
        # Resize để tăng chất lượng OCR
        height, width = plate_img.shape[:2]
        if height < 100:
            scale = 100 / height
            plate_img = cv2.resize(plate_img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        
        # Chuyển sang ảnh xám
        if len(plate_img.shape) == 3:
            gray = cv2.cvtColor(plate_img, cv2.COLOR_BGR2GRAY)
        else:
            gray = plate_img
        
        # Tăng độ tương phản
        gray = cv2.equalizeHist(gray)
        
        # Denoise
        denoised = cv2.fastNlMeansDenoising(gray)
        
        # Threshold adaptive để tách text khỏi background
        thresh = cv2.adaptiveThreshold(
            denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
            cv2.THRESH_BINARY, 11, 2
        )
        
        # Thử cả ảnh âm bản
        inverted = cv2.bitwise_not(thresh)
        
        return thresh, inverted
    
    def read_plate_text(self, plate_img: np.ndarray) -> Tuple[str, float]:
        """
        Đọc text từ vùng biển số bằng EasyOCR
        
        Returns:
            (text, confidence)
        """
        # Tiền xử lý
        thresh, inverted = self.preprocess_plate_for_ocr(plate_img)
        
        best_text = ""
        best_confidence = 0.0
        
        # Thử đọc cả hai phiên bản (normal và inverted)
        for img_version in [plate_img, thresh, inverted]:
            try:
                results = self.reader.readtext(img_version, detail=1, paragraph=False)
                
                for bbox, text, conf in results:
                    if conf > best_confidence:
                        best_text = text
                        best_confidence = conf
                        
            except Exception as e:
                continue
        
        # Làm sạch text
        cleaned_text = self._clean_ocr_text(best_text)
        
        return cleaned_text, best_confidence
    
    def _clean_ocr_text(self, text: str) -> str:
        """
        Làm sạch text từ OCR (loại bỏ ký tự không hợp lệ)
        """
        # Chỉ giữ chữ cái, số, dấu gạch ngang, dấu chấm
        text = re.sub(r'[^A-Za-z0-9.\-]', '', text)
        
        # Viết hoa tất cả
        text = text.upper()
        
        return text
    
    def apply_vietnam_license_plate_rules(self, text: str) -> str:
        """
        Áp dụng luật biển số Việt Nam để sửa lỗi OCR 
        Format biển số VN:
        - Xe máy: 59-A1234.56 (2 số + 1 chữ + gạch + 3-5 số + chấm + 2 số)
        - Ô tô: 30K1-12345 (2 số + 1-2 chữ + 1 số + gạch + 4-5 số)
        - Ô tô mới: 30K-12345 (2 số + 1 chữ + gạch + 5 số)
        """
        if not text:
            return text
        
        # Loại bỏ khoảng trắng
        text = text.replace(' ', '')
        
        # Tách các phần
        # Pattern 1: XXY-NNN.NN hoặc XXY-NNNN.NN (xe máy)
        pattern1 = r'^(\d{2})([A-Z]{1})[-.]?(\d{3,5})\.?(\d{2})?$'
        match = re.match(pattern1, text)
        if match:
            province = match.group(1)
            letter = match.group(2)
            number1 = match.group(3)
            number2 = match.group(4) if match.group(4) else ''
            
            # Sửa chữ cái thường bị nhầm
            letter = self._fix_letter(letter)
            
            if number2:
                return f"{province}{letter}-{number1}.{number2}"
            else:
                return f"{province}{letter}-{number1}"
        
        # Pattern 2: XXYZ-NNNNN (ô tô)
        pattern2 = r'^(\d{2})([A-Z]{1,2})(\d{0,1})[-.]?(\d{4,5})$'
        match = re.match(pattern2, text)
        if match:
            province = match.group(1)
            letters = match.group(2)
            digit = match.group(3) if match.group(3) else ''
            number = match.group(4)
            
            # Sửa chữ cái
            letters = ''.join([self._fix_letter(c) for c in letters])
            
            return f"{province}{letters}{digit}-{number}"
        
        # Nếu không khớp pattern nào, thử sửa một số lỗi thường gặp
        return self._general_fix(text)
    
    def _fix_letter(self, letter: str) -> str:
        """
        Sửa các chữ cái thường bị nhầm với số
        """
        # Trong biển số VN, các vị trí chữ cái không được là số
        # Ưu tiên chuyển về chữ
        replacements = {
            '0': 'O', '1': 'I', '5': 'S', '8': 'B',
            '6': 'G', '2': 'Z'
        }
        
        if letter in replacements:
            return replacements[letter]
        
        return letter
    
    def _fix_number(self, number: str) -> str:
        """
        Sửa các số thường bị nhầm với chữ
        """
        replacements = {
            'O': '0', 'I': '1', 'L': '1', 'S': '5',
            'B': '8', 'G': '6', 'Z': '2', 'Q': '0', 'D': '0'
        }
        
        result = ''
        for char in number:
            if char in replacements:
                result += replacements[char]
            else:
                result += char
        
        return result
    
    def _general_fix(self, text: str) -> str:
        """
        Sửa chung khi không khớp pattern cụ thể
        """
        if len(text) < 5:
            return text
        
        # Giả sử 2 ký tự đầu là số (mã tỉnh)
        province = self._fix_number(text[:2])
        
        # Tìm vị trí số đầu tiên sau mã tỉnh
        rest = text[2:]
        
        # Thêm dấu gạch nếu thiếu
        if '-' not in rest and '.' not in rest:
            # Tìm vị trí để thêm dấu gạch (sau chữ cái)
            for i, char in enumerate(rest):
                if char.isdigit() and i > 0:
                    rest = rest[:i] + '-' + rest[i:]
                    break
        
        return province + rest
    
    def detect_single(self, image_path: str) -> Tuple[Optional[np.ndarray], str, float, str]:
        """
        Nhận diện một biển số từ ảnh
        
        Returns:
            (output_image, license_plate_text, confidence, status_message)
        """
        try:
            # Đọc ảnh
            image = cv2.imread(image_path)
            if image is None:
                return None, "", 0.0, "Không thể đọc ảnh"
            
            # Tiền xử lý
            processed = self.preprocess_image(image)
            
            # Tìm vùng biển số
            plate_regions = self.find_license_plate_regions(processed)
            
            if not plate_regions:
                return image, "", 0.0, "Không tìm thấy biển số trong ảnh"
            
            # Lấy vùng biển số đầu tiên (lớn nhất)
            x, y, w, h = plate_regions[0]
            
            # Mở rộng một chút để đảm bảo capture đủ
            padding = 5
            x = max(0, x - padding)
            y = max(0, y - padding)
            w = min(processed.shape[1] - x, w + 2 * padding)
            h = min(processed.shape[0] - y, h + 2 * padding)
            
            # Crop vùng biển số
            plate_img = processed[y:y+h, x:x+w]
            
            # Đọc text bằng OCR
            text, confidence = self.read_plate_text(plate_img)
            
            # Áp dụng luật biển số VN
            corrected_text = self.apply_vietnam_license_plate_rules(text)
            
            # Vẽ kết quả lên ảnh
            output_image = image.copy()
            cv2.rectangle(output_image, (x, y), (x+w, y+h), (0, 255, 0), 2)
            
            # Vẽ text
            label = f"{corrected_text} ({confidence*100:.1f}%)"
            cv2.putText(output_image, label, (x, y-10), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            
            status = "success" if corrected_text else "Không nhận diện được text"
            
            return output_image, corrected_text, confidence, status
            
        except Exception as e:
            return None, "", 0.0, f"Lỗi: {str(e)}"
    
    def detect_multiple(self, image_path: str | np.ndarray, max_plates: int = 10) -> Tuple[Optional[np.ndarray], List[Dict], str, str]:
        """
        Nhận diện nhiều biển số trong một ảnh
        
        Returns:
            (output_image, plates_list, status, message)
            plates_list: [{'plate': str, 'confidence': float, 'bbox': [x,y,w,h]}, ...]
        """
        try:
            # Đọc ảnh
            image = image_path if isinstance(image_path, np.ndarray) else cv2.imread(image_path)
            if image is None:
                return None, [], "error", "Không thể đọc ảnh"
            
            # Tiền xử lý
            processed = self.preprocess_image(image)
            
            # Tìm vùng biển số
            plate_regions = self.find_license_plate_regions(processed)
            
            if not plate_regions:
                return image, [], "warning", "Không tìm thấy biển số trong ảnh"
            
            # Giới hạn số lượng
            plate_regions = plate_regions[:max_plates]
            
            plates_list = []
            output_image = image.copy()
            
            for idx, (x, y, w, h) in enumerate(plate_regions):
                # Mở rộng một chút
                padding = 5
                x_crop = max(0, x - padding)
                y_crop = max(0, y - padding)
                w_crop = min(processed.shape[1] - x_crop, w + 2 * padding)
                h_crop = min(processed.shape[0] - y_crop, h + 2 * padding)
                
                # Crop vùng biển số
                plate_img = processed[y_crop:y_crop+h_crop, x_crop:x_crop+w_crop]
                
                # Đọc text
                text, confidence = self.read_plate_text(plate_img)
                
                # Áp dụng luật
                corrected_text = self.apply_vietnam_license_plate_rules(text)
                
                if corrected_text:  # Chỉ thêm nếu có text
                    plates_list.append({
                        'plate': corrected_text,
                        'raw': text,
                        'confidence': float(confidence),
                        'bbox': [int(v) for v in (x, y, w, h)]
                    })
                    
                    # Vẽ lên ảnh
                    color = (0, 255, 0) if confidence > 0.5 else (0, 165, 255)
                    cv2.rectangle(output_image, (x, y), (x+w, y+h), color, 2)
                    
                    label = f"#{idx+1}: {corrected_text} ({confidence*100:.1f}%)"
                    cv2.putText(output_image, label, (x, y-10), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            
            if not plates_list:
                return output_image, [], "warning", "Tìm thấy vùng nghi ngờ nhưng không đọc được text"
            
            status = "success"
            message = f"Đã nhận diện {len(plates_list)} biển số"
            
            return output_image, plates_list, status, message
            
        except Exception as e:
            return None, [], "error", f"Lỗi: {str(e)}"
