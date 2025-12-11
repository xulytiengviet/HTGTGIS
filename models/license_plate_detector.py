import cv2
import numpy as np
import easyocr
import re
import os
from pathlib import Path

class LicensePlateDetector:
    """
    Class xử lý nhận diện biển số xe máy và ô tô
    Sử dụng YOLOv8 để phát hiện biển số + EasyOCR để đọc text
    """
    
    def __init__(self):
        # Khởi tạo EasyOCR reader với tiếng Anh
        self.reader = easyocr.Reader(['en'], gpu=False)
        
        # Khởi tạo YOLOv8 model
        self.yolo_model = None
        self.use_yolo = False
        
        # Tìm model YOLOv8 đã train
        model_paths = [
            Path(__file__).parent / 'trained' / 'yolov8_lp.pt',
            Path(__file__).parent.parent / 'train' / 'yolov8' / 'runs' / 'license_plate_detector' / 'weights' / 'best.pt',
            Path(__file__).parent.parent / 'yolov8_lp.pt',
        ]
        
        for model_path in model_paths:
            if model_path.exists():
                try:
                    from ultralytics import YOLO
                    self.yolo_model = YOLO(str(model_path))
                    self.use_yolo = True
                    print(f"✅ Đã load YOLOv8 model: {model_path}")
                    break
                except Exception as e:
                    print(f"⚠️ Không thể load YOLOv8 từ {model_path}: {e}")
        
        if not self.use_yolo:
            print("⚠️ Không tìm thấy YOLOv8 model, sử dụng phương pháp contour detection")
    
    def auto_rotate_image(self, image):
        """
        Tự động xoay ảnh để biển số nằm ngang
        """
        try:
            # Phát hiện góc nghiêng bằng cách tìm cạnh
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
            edges = cv2.Canny(gray, 50, 150, apertureSize=3)
            lines = cv2.HoughLinesP(edges, 1, np.pi/180, 100, minLineLength=100, maxLineGap=10)
            
            if lines is not None and len(lines) > 0:
                # Tính góc trung bình
                angles = []
                for line in lines:
                    x1, y1, x2, y2 = line[0]
                    angle = np.degrees(np.arctan2(y2 - y1, x2 - x1))
                    angles.append(angle)
                
                median_angle = np.median(angles)
                
                # Nếu góc nghiêng > 5 độ, xoay lại
                if abs(median_angle) > 5 and abs(median_angle) < 45:
                    center = (image.shape[1] // 2, image.shape[0] // 2)
                    rotation_matrix = cv2.getRotationMatrix2D(center, median_angle, 1.0)
                    rotated = cv2.warpAffine(image, rotation_matrix, (image.shape[1], image.shape[0]),
                                            flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
                    return rotated
        except:
            pass
        
        return image
    
    def preprocess_image(self, image):
        """
        Tiền xử lý ảnh để tăng chất lượng nhận diện
        """
        # Chuyển sang ảnh xám
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Tăng kích thước nếu ảnh quá nhỏ
        height, width = gray.shape
        if height < 500 or width < 500:
            scale = max(500/height, 500/width)
            gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        
        return gray
    
    def detect_license_plate_contours(self, image):
        """
        Phát hiện biển số bằng phương pháp contour
        Phù hợp cho cả xe máy và ô tô
        """
        gray = self.preprocess_image(image)
        
        # Bilateral filter - giảm nhiễu nhưng giữ cạnh
        bilateral = cv2.bilateralFilter(gray, 11, 17, 17)
        
        # Phát hiện cạnh với Canny
        edged = cv2.Canny(bilateral, 30, 200)
        
        # Tìm contours
        contours, _ = cv2.findContours(edged.copy(), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        contours = sorted(contours, key=cv2.contourArea, reverse=True)[:15]
        
        license_plate_contours = []
        
        for contour in contours:
            # Tính chu vi và xấp xỉ contour
            perimeter = cv2.arcLength(contour, True)
            approx = cv2.approxPolyDP(contour, 0.018 * perimeter, True)
            
            # Lấy bounding box
            x, y, w, h = cv2.boundingRect(approx)
            aspect_ratio = w / float(h)
            area = cv2.contourArea(contour)
            
            # Điều kiện cho biển số:
            # - 4 góc (hình chữ nhật)
            # - Tỷ lệ khung hình phù hợp (1.5 - 5.0 cho ô tô, 1.2 - 4.0 cho xe máy)
            # - Diện tích hợp lý
            if len(approx) == 4 and 1.2 <= aspect_ratio <= 5.5 and area > 1000:
                license_plate_contours.append({
                    'contour': approx,
                    'bbox': (x, y, w, h),
                    'area': area,
                    'aspect_ratio': aspect_ratio
                })
        
        return license_plate_contours
    
    def detect_license_plate_cascade(self, image):
        """
        Phương pháp dự phòng sử dụng morphological operations
        """
        gray = self.preprocess_image(image)
        
        # Top-hat và Black-hat transform
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (17, 5))
        tophat = cv2.morphologyEx(gray, cv2.MORPH_TOPHAT, kernel)
        blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
        
        # Kết hợp
        combined = cv2.add(tophat, blackhat)
        
        # Threshold
        _, thresh = cv2.threshold(combined, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Tìm contours
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        candidates = []
        for contour in contours:
            x, y, w, h = cv2.boundingRect(contour)
            aspect_ratio = w / float(h)
            area = w * h
            
            if 1.2 <= aspect_ratio <= 5.5 and area > 1000:
                candidates.append({
                    'contour': contour,
                    'bbox': (x, y, w, h),
                    'area': area,
                    'aspect_ratio': aspect_ratio
                })
        
        return candidates
    
    def detect_license_plate_yolo(self, image):
        """
        Phát hiện biển số bằng YOLOv8 - Độ chính xác cao nhất
        """
        if not self.use_yolo or self.yolo_model is None:
            return []
        
        try:
            # Dự đoán với YOLOv8 - Giảm threshold để phát hiện tốt hơn
            results = self.yolo_model.predict(image, conf=0.15, verbose=False)
            
            candidates = []
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    # Lấy tọa độ bounding box
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    x, y, w, h = int(x1), int(y1), int(x2-x1), int(y2-y1)
                    
                    # Tính thông tin
                    aspect_ratio = w / float(h) if h > 0 else 0
                    area = w * h
                    confidence = float(box.conf[0])
                    
                    candidates.append({
                        'bbox': (x, y, w, h),
                        'area': area,
                        'aspect_ratio': aspect_ratio,
                        'confidence': confidence,
                        'source': 'yolo'
                    })
            
            # Sắp xếp theo confidence
            candidates = sorted(candidates, key=lambda x: x.get('confidence', 0), reverse=True)
            return candidates
            
        except Exception as e:
            print(f"Lỗi khi dùng YOLOv8: {e}")
            return []
    
    def extract_plate_region(self, image, bbox):
        """
        Cắt và tiền xử lý vùng biển số
        """
        x, y, w, h = bbox
        
        # Mở rộng vùng một chút để đảm bảo không bỏ sót
        padding = 5
        x = max(0, x - padding)
        y = max(0, y - padding)
        w = min(image.shape[1] - x, w + 2*padding)
        h = min(image.shape[0] - y, h + 2*padding)
        
        plate_crop = image[y:y+h, x:x+w]
        
        return plate_crop
    
    def preprocess_plate_for_ocr(self, plate_image):
        """
        Tiền xử lý biển số trước khi OCR - Tối ưu cho biển số phản quang Việt Nam
        Đặc trưng: nền trắng/vàng phản quang, chữ đen, font vuông
        """
        try:
            # Chuyển sang grayscale
            if len(plate_image.shape) == 3:
                gray = cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)
            else:
                gray = plate_image.copy()
            
            # Kiểm tra kích thước hợp lệ
            if gray.shape[0] < 10 or gray.shape[1] < 30:
                return [gray]
            
            # Resize lớn hơn để OCR chính xác - biển số cần chiều cao >= 80px
            target_height = 120  # Tăng từ 60 lên 120 để OCR tốt hơn
            if gray.shape[0] < target_height:
                scale = target_height / gray.shape[0]
                gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
            
            # Denoise mạnh hơn để loại nhiễu phản quang
            denoised = cv2.fastNlMeansDenoising(gray, h=15, templateWindowSize=7, searchWindowSize=21)
            
            # Tăng độ tương phản - quan trọng cho biển phản quang
            clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8,8))
            enhanced = clahe.apply(denoised)
            
            # Normalize để chuẩn hóa độ sáng
            normalized = cv2.normalize(enhanced, None, 0, 255, cv2.NORM_MINMAX)
            
            # Cân bằng histogram để chữ đen nổi rõ trên nền trắng/vàng
            equalized = cv2.equalizeHist(normalized)
            
            # Làm mịn nhẹ trước khi threshold
            blurred = cv2.GaussianBlur(equalized, (3, 3), 0)
            
            # Otsu threshold - tự động tìm ngưỡng tốt nhất
            _, binary_otsu = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            
            # Adaptive threshold - tốt cho ánh sáng không đều
            adaptive_mean = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_MEAN_C, 
                                                  cv2.THRESH_BINARY, 15, 10)
            
            adaptive_gaussian = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                                      cv2.THRESH_BINARY, 15, 10)
            
            # Morphological operations để làm sạch và kết nối ký tự
            kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
            morph_otsu = cv2.morphologyEx(binary_otsu, cv2.MORPH_CLOSE, kernel)
            morph_otsu = cv2.morphologyEx(morph_otsu, cv2.MORPH_OPEN, kernel)
            
            # Trả về 3 phiên bản tốt nhất (giảm từ 5 xuống 3 để tăng tốc)
            return [equalized, morph_otsu, adaptive_gaussian]
        
        except Exception as e:
            print(f"Error in preprocess_plate_for_ocr: {e}")
            if len(plate_image.shape) == 3:
                return [cv2.cvtColor(plate_image, cv2.COLOR_BGR2GRAY)]
            return [plate_image]
    
    def clean_text(self, text):
        """
        Làm sạch text kết quả từ OCR - Tối ưu cho biển số Việt Nam
        Loại bỏ nhiễu, chữ thừa, chuẩn hóa format
        """
        if not text:
            return ""
        
        # Chuyển sang chữ hoa và loại bỏ khoảng trắng
        text = text.upper().strip()
        
        # Loại bỏ các từ nhiễu thường gặp (tên hãng xe, chữ trên xe)
        noise_words = ['HONDA', 'YAMAHA', 'SUZUKI', 'PIAGGIO', 'SYM', 'VESPA', 
                       'WINNER', 'EXCITER', 'VISION', 'LEAD', 'AIR', 'BLADE',
                       'VIET', 'NAM', 'VN', 'VIETNAM', 'HON', 'YAM', 'SYM']
        for noise in noise_words:
            text = text.replace(noise, '')
        
        # Loại bỏ ký tự đặc biệt, chỉ giữ chữ và số
        text = re.sub(r'[^A-Z0-9]', '', text)
        
        # Nếu text quá ngắn (biển số VN ít nhất 7-8 ký tự)
        if len(text) < 5:
            return ""
        
        # Giới hạn độ dài tối đa (biển số VN không quá 9 ký tự)
        if len(text) > 12:
            # Tìm pattern biển số trong chuỗi dài
            # Pattern: 2-3 số + 1 chữ + 4-5 số
            pattern = r'\d{2,3}[A-Z]\d{4,5}'
            matches = re.findall(pattern, text)
            if matches:
                text = matches[0]
            else:
                text = text[:10]
        
        # Sửa các lỗi OCR thường gặp
        ocr_fixes = {
            'O': '0', 'D': '0', 'Q': '0',  # Chữ O, D, Q -> số 0
            'I': '1', 'L': '1', 'T': '1',  # Chữ I, L, T -> số 1  
            'Z': '2',                       # Chữ Z -> số 2
            'S': '5',                       # Chữ S -> số 5
            'G': '6',                       # Chữ G -> số 6
            'B': '8',                       # Chữ B -> số 8
        }
        
        # Áp dụng fix thông minh dựa vào ngữ cảnh
        result = []
        for i, char in enumerate(text):
            prev_is_digit = i > 0 and text[i-1].isdigit()
            next_is_digit = i < len(text)-1 and text[i+1].isdigit()
            
            # Nếu chữ nằm giữa số -> có thể là số bị OCR sai
            if char.isalpha() and prev_is_digit and next_is_digit:
                result.append(ocr_fixes.get(char, char))
            # Nếu chữ T/I/L ở cuối sau số -> có thể là số 1
            elif char in ['T', 'I', 'L'] and prev_is_digit and not next_is_digit:
                result.append('1')
            # Nếu là số đầu tiên hoặc số cuối
            elif char.isdigit():
                result.append(char)
            # Nếu là chữ cái hợp lệ
            else:
                result.append(char)
        
        cleaned = ''.join(result)
        
        # Tìm pattern biển số Việt Nam: 2-3 số + 1 chữ + 4-5 số
        vn_pattern = r'(\d{2,3})([A-Z])(\d{4,5})'
        match = re.search(vn_pattern, cleaned)
        if match:
            prefix, letter, suffix = match.groups()
            # Validate chữ cái (không có I, O, Q, W trong biển số VN)
            invalid_letters = {'I': 'H', 'O': 'D', 'Q': 'C', 'W': 'V'}
            if letter in invalid_letters:
                letter = invalid_letters[letter]
            return prefix + letter + suffix
        
        # Thử đảo ngược HOÀN TOÀN chuỗi nếu không match pattern VN
        # VD: 2222249E1 -> đảo thành 1E9422222
        # Sau đó thử match lại
        reversed_text = cleaned[::-1]
        vn_match_reversed = re.search(vn_pattern, reversed_text)
        if vn_match_reversed:
            prefix, letter, suffix = vn_match_reversed.groups()
            invalid_letters = {'I': 'H', 'O': 'D', 'Q': 'C', 'W': 'V'}
            if letter in invalid_letters:
                letter = invalid_letters[letter]
            return prefix + letter + suffix
        
        # Pattern ngược kiểu 2: 4-6 số + 1 chữ + 1-3 số (sai thứ tự từ OCR)
        # VD: 6666661A -> 66666 + 6 + 1A (sai)
        reverse_pattern2 = r'^(\d{4,6})([A-Z])(\d{1,3})$'
        match = re.search(reverse_pattern2, cleaned)
        if match:
            suffix, letter, prefix = match.groups()
            # Đảo ngược lại thành đúng format VN
            invalid_letters = {'I': 'H', 'O': 'D', 'Q': 'C', 'W': 'V'}
            if letter in invalid_letters:
                letter = invalid_letters[letter]
            # Kiểm tra độ dài hợp lý
            if 2 <= len(prefix) <= 3 and 4 <= len(suffix) <= 5:
                return prefix + letter + suffix
        
        # Nếu không match pattern VN, trả về text đã clean (cho biển số quốc tế)
        if len(cleaned) >= 5 and any(c.isdigit() for c in cleaned):
            return cleaned
        
        return ""
    
    def ocr_plate(self, plate_image):
        """
        Nhận diện text trên biển số với nhiều phương pháp tối ưu
        Ưu tiên format biển số Việt Nam
        """
        preprocessed_images = self.preprocess_plate_for_ocr(plate_image)
        
        all_results = []
        
        for idx, img in enumerate(preprocessed_images):
            try:
                # OCR với EasyOCR - paragraph mode tối ưu
                results = self.reader.readtext(
                    img, 
                    detail=1, 
                    paragraph=True,
                    width_ths=0.6,   # Giảm xuống để ghép text tốt hơn
                    height_ths=0.5,
                    decoder='greedy',
                    beamWidth=3,     # Giảm từ 5 xuống 3 để nhanh hơn
                    batch_size=4     # Tăng batch size để xử lý nhanh hơn
                )
                
                for result in results:
                    if len(result) == 3:
                        bbox, text, confidence = result
                        if confidence > 0.2:  # Tăng threshold lên 0.2 để chính xác hơn
                            cleaned = self.clean_text(text)
                            if cleaned and len(cleaned) >= 5:
                                all_results.append({
                                    'text': cleaned,
                                    'confidence': confidence,
                                    'original': text,
                                    'preprocess_idx': idx
                                })
                
                # Chỉ thử non-paragraph nếu paragraph không ra kết quả tốt
                if idx == 0 and len(all_results) == 0:
                    results2 = self.reader.readtext(
                        img, 
                        detail=1, 
                        paragraph=False,
                        width_ths=0.4,  # Tăng để giảm số text box
                        height_ths=0.4,
                        decoder='greedy',
                        batch_size=4
                    )
                
                    # Ghép các text liên tiếp thành chuỗi hoàn chỉnh
                    if len(results2) >= 2:
                        # Sắp xếp theo vị trí x (trái -> phải) để đọc đúng thứ tự
                        sorted_results = []
                        for result in results2:
                            if len(result) == 3:
                                bbox, text, conf = result
                                # Lấy tọa độ x của góc trái trên
                                x_pos = bbox[0][0] if isinstance(bbox, list) else 0
                                sorted_results.append((x_pos, text, conf))
                        
                        # Sort theo x position từ trái sang phải
                        sorted_results.sort(key=lambda r: r[0])
                        
                        combined_text = ''
                        total_confidence = 0
                        valid_results = 0
                        
                        for x_pos, text, conf in sorted_results:
                            if conf > 0.1:
                                combined_text += text.upper().strip()
                                total_confidence += conf
                                valid_results += 1
                        
                        if valid_results > 0:
                            avg_confidence = total_confidence / valid_results
                            cleaned = self.clean_text(combined_text)
                            if cleaned and len(cleaned) >= 5:
                                all_results.append({
                                    'text': cleaned,
                                    'confidence': avg_confidence,
                                    'original': combined_text,
                                    'preprocess_idx': idx,
                                    'method': 'combined'
                                })
                        
            except Exception as e:
                print(f"OCR error (preprocess {idx}): {e}")
                continue
        
        # Nếu không có kết quả, thử với whitelist
        if not all_results:
            try:
                # OCR với allowlist chỉ chữ số hợp lệ
                results = self.reader.readtext(preprocessed_images[0], detail=1, 
                                              allowlist='0123456789ABCDEFGHKLMNPRSTUVXYZ')
                for (bbox, text, confidence) in results:
                    cleaned = self.clean_text(text)
                    if cleaned and len(cleaned) >= 3:
                        all_results.append({
                            'text': cleaned,
                            'confidence': confidence,
                            'original': text
                        })
            except:
                pass
        
        # Loại bỏ trùng lặp - ưu tiên confidence cao và độ dài đúng
        unique_results = {}
        for result in all_results:
            text = result['text']
            if text not in unique_results:
                unique_results[text] = result
            else:
                # Giữ kết quả có confidence cao hơn
                if result['confidence'] > unique_results[text]['confidence']:
                    unique_results[text] = result
        
        # Chuyển về list và sắp xếp theo độ tin cậy
        final_results = list(unique_results.values())
        final_results.sort(key=lambda x: x['confidence'], reverse=True)
        
        return final_results
    
    def validate_license_plate(self, text, strict=False):
        """
        Kiểm tra tính hợp lệ của biển số
        strict=True: Chỉ chấp nhận format Việt Nam
        strict=False: Chấp nhận cả biển quốc tế
        """
        if not text or len(text) < 5:
            return False
        
        # Độ dài hợp lý
        if len(text) > 12:
            return False
        
        # Phải có cả chữ và số
        has_letter = any(c.isalpha() for c in text)
        has_digit = any(c.isdigit() for c in text)
        
        if not (has_letter and has_digit):
            return False
        
        # Pattern biển số Việt Nam: 2-3 số + 1 chữ + 4-5 số
        vn_pattern = r'^\d{2,3}[A-Z]\d{4,5}$'
        if re.match(vn_pattern, text):
            # Kiểm tra chữ cái hợp lệ (không có I, O, Q, W)
            letter = re.search(r'[A-Z]', text).group()
            if letter not in ['I', 'O', 'Q', 'W']:
                return True
        
        # Nếu strict mode, chỉ chấp nhận format VN
        if strict:
            return False
        
        # Mode không strict: chấp nhận biển quốc tế
        # Ít nhất 5 ký tự, có chữ và số
        if len(text) >= 5 and has_letter and has_digit:
            # Không được toàn chữ hoặc toàn số
            all_letters = all(c.isalpha() for c in text)
            all_digits = all(c.isdigit() for c in text)
            if not (all_letters or all_digits):
                return True
        
        return False
    
    def detect(self, image_path):
        """
        Hàm chính: Phát hiện và nhận diện biển số với độ chính xác cao
        """
        try:
            # Đọc ảnh
            image = cv2.imread(image_path)
            if image is None:
                return None, None, "error", "Không thể đọc ảnh", 0
            
            # Kiểm tra kích thước ảnh
            if image.shape[0] < 50 or image.shape[1] < 50:
                return None, None, "error", "Ảnh quá nhỏ để xử lý", 0
            
            # Resize ảnh lớn xuống để tăng tốc (giữ tỷ lệ)
            max_dimension = 1920
            height, width = image.shape[:2]
            if height > max_dimension or width > max_dimension:
                scale = max_dimension / max(height, width)
                new_width = int(width * scale)
                new_height = int(height * scale)
                image = cv2.resize(image, (new_width, new_height), interpolation=cv2.INTER_AREA)
            
            # Tạo bản sao để vẽ
            output_image = image.copy()
            
            # Phát hiện biển số bằng nhiều phương pháp
            candidates = []
            
            # PHƯƠNG PHÁP 1 (ƯU TIÊN): YOLOv8 - Nếu có model
            if self.use_yolo:
                print("🔍 Sử dụng YOLOv8 để phát hiện biển số...")
                yolo_plates = self.detect_license_plate_yolo(image)
                if yolo_plates:
                    candidates.extend(yolo_plates)
                    print(f"✅ YOLOv8 tìm thấy {len(yolo_plates)} biển số")
            
            # PHƯƠNG PHÁP 2 (DỰ PHÒNG): Contour detection
            if not candidates or len(candidates) < 3:
                print("🔍 Sử dụng Contour detection...")
                contour_plates = self.detect_license_plate_contours(image)
                candidates.extend(contour_plates)
            
            # PHƯƠNG PHÁP 3 (DỰ PHÒNG): Morphological operations
            if not candidates or len(candidates) < 3:
                print("🔍 Sử dụng Morphological operations...")
                cascade_plates = self.detect_license_plate_cascade(image)
                candidates.extend(cascade_plates)
            
            # Loại bỏ trùng lặp và sắp xếp
            # Ưu tiên: YOLOv8 confidence > diện tích
            def sort_key(x):
                if x.get('source') == 'yolo':
                    return (2, x.get('confidence', 0), x['area'])
                return (1, 0, x['area'])
            
            candidates = sorted(candidates, key=sort_key, reverse=True)
            
            best_result = None
            best_confidence = 0
            best_bbox = None
            
            # Thử OCR trên các vùng ứng viên - ưu tiên vùng có tỷ lệ khung hình đúng
            for candidate in candidates[:10]:  # Thử 10 vùng tốt nhất
                bbox = candidate['bbox']
                plate_region = self.extract_plate_region(image, bbox)
                
                # OCR
                ocr_results = self.ocr_plate(plate_region)
                
                for result in ocr_results:
                    # Validate chặt chẽ theo format biển số Việt Nam
                    if self.validate_license_plate(result['text']):
                        # Điểm số dựa trên confidence và tỷ lệ khung hình
                        aspect_ratio = candidate['aspect_ratio']
                        # Biển số VN thường có tỷ lệ 2:1 đến 4:1
                        aspect_score = 1.0
                        if 2.0 <= aspect_ratio <= 4.5:
                            aspect_score = 1.2
                        
                        score = result['confidence'] * aspect_score
                        
                        if score > best_confidence:
                            best_confidence = result['confidence']
                            best_result = result['text']
                            best_bbox = bbox
            
            # Nếu không tìm thấy với validation chặt, thử OCR trên toàn bộ ảnh
            if not best_result:
                print("Không tìm thấy với contour, thử OCR toàn ảnh...")
                gray = self.preprocess_image(image)
                ocr_results = self.ocr_plate(gray)
                
                for result in ocr_results:
                    if self.validate_license_plate(result['text']):
                        best_result = result['text']
                        best_confidence = result['confidence']
                        break
            
            # Nếu vẫn không có kết quả, thử với các vùng candidate không validate
            if not best_result and candidates:
                print("Thử OCR các vùng candidate mà không validation chặt...")
                for candidate in candidates[:5]:
                    bbox = candidate['bbox']
                    plate_region = self.extract_plate_region(image, bbox)
                    ocr_results = self.ocr_plate(plate_region)
                    
                    if ocr_results and len(ocr_results) > 0:
                        # Lấy kết quả tốt nhất kể cả không validate
                        result = ocr_results[0]
                        if len(result['text']) >= 3:
                            best_result = result['text']
                            best_confidence = result['confidence']
                            best_bbox = bbox
                            break
            
            # Vẽ kết quả lên ảnh
            if best_bbox:
                x, y, w, h = best_bbox
                cv2.rectangle(output_image, (x, y), (x+w, y+h), (0, 255, 0), 3)
                
                if best_result:
                    # Vẽ text trên ảnh
                    font_scale = min(w, h) / 100
                    thickness = max(2, int(font_scale * 2))
                    cv2.putText(output_image, best_result, (x, y - 10), 
                               cv2.FONT_HERSHEY_SIMPLEX, font_scale, (0, 255, 0), thickness)
            
            # Kết quả
            if best_result:
                status = "success"
                message = f"Nhận diện thành công - Biển số: {best_result} (Độ tin cậy: {best_confidence:.1%})"
            else:
                status = "error"
                message = "Không phát hiện được biển số. Vui lòng thử ảnh khác có biển số rõ ràng hơn hoặc chất lượng ảnh tốt hơn."
            
            return output_image, best_result, status, message, best_confidence
        
        except Exception as e:
            print(f"Error in detect: {e}")
            import traceback
            traceback.print_exc()
            return None, None, "error", f"Lỗi xử lý: {str(e)}", 0
