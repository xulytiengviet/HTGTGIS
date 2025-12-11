"""
SCRIPT 5: TÍCH HỢP MODEL VÀO FLASK
Thay thế EasyOCR bằng trained model
"""

import cv2
import numpy as np
import torch
import torch.nn as nn
from pathlib import Path
from ultralytics import YOLO
import re

# Import CRNN model
import sys
sys.path.append(str(Path(__file__).parent))
from train_ocr import CRNN

class AILicensePlateDetector:
    """
    Detector sử dụng trained models (YOLOv8 + CRNN)
    """
    
    def __init__(self):
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
        print(f"Device: {self.device}")
        
        # Load YOLOv8
        yolo_path = Path(__file__).parent.parent.parent / "models" / "trained" / "yolov8_lp.pt"
        if yolo_path.exists():
            self.yolo_model = YOLO(str(yolo_path))
            print(f"✅ Loaded YOLO: {yolo_path}")
        else:
            print(f"⚠️ YOLO model not found: {yolo_path}")
            self.yolo_model = None
        
        # Load CRNN
        crnn_path = Path(__file__).parent.parent.parent / "models" / "trained" / "crnn_ocr.pth"
        if crnn_path.exists():
            checkpoint = torch.load(crnn_path, map_location=self.device)
            self.crnn_model = CRNN(img_height=checkpoint.get('img_height', 64))
            self.crnn_model.load_state_dict(checkpoint['model_state_dict'])
            self.crnn_model.to(self.device)
            self.crnn_model.eval()
            self.characters = checkpoint.get('characters', '0123456789ABCDEFGHKLMNPRSTUVXYZ-')
            print(f"✅ Loaded CRNN: {crnn_path}")
        else:
            print(f"⚠️ CRNN model not found: {crnn_path}")
            self.crnn_model = None
    
    def detect_plates(self, image_path):
        """
        Phát hiện biển số trong ảnh
        """
        if self.yolo_model is None:
            return []
        
        results = self.yolo_model(image_path, conf=0.25)
        plates = []
        
        image = cv2.imread(image_path)
        
        for result in results:
            boxes = result.boxes
            for box in boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])
                
                # Crop biển số
                plate_img = image[y1:y2, x1:x2]
                
                plates.append({
                    'bbox': (x1, y1, x2, y2),
                    'confidence': conf,
                    'image': plate_img
                })
        
        return plates
    
    def recognize_text(self, plate_image):
        """
        Nhận diện text trên biển số
        """
        if self.crnn_model is None:
            return None, 0.0
        
        # Preprocess
        img_height = 64
        height, width = plate_image.shape[:2]
        new_width = int(width * (img_height / height))
        plate_resized = cv2.resize(plate_image, (new_width, img_height))
        
        # Resize to fixed width
        plate_resized = cv2.resize(plate_resized, (256, img_height))
        
        # Normalize
        plate_tensor = torch.from_numpy(plate_resized).float()
        plate_tensor = plate_tensor.permute(2, 0, 1)  # HWC to CHW
        plate_tensor = plate_tensor / 255.0
        mean = torch.tensor([0.485, 0.456, 0.406]).view(3, 1, 1)
        std = torch.tensor([0.229, 0.224, 0.225]).view(3, 1, 1)
        plate_tensor = (plate_tensor - mean) / std
        plate_tensor = plate_tensor.unsqueeze(0).to(self.device)
        
        # Inference
        with torch.no_grad():
            output = self.crnn_model(plate_tensor)  # [W, B, num_chars]
        
        # Decode
        text, confidence = self.decode_output(output)
        
        # Post-processing theo format VN
        text = self.post_process_vn(text)
        
        return text, confidence
    
    def decode_output(self, output):
        """
        Decode CTC output
        """
        output = output.permute(1, 0, 2)  # [B, W, num_chars]
        output = torch.nn.functional.softmax(output, dim=2)
        
        # Greedy decoding
        _, max_indices = torch.max(output, dim=2)
        max_indices = max_indices.squeeze(0).cpu().numpy()
        
        # Remove duplicates and blanks
        prev_char = None
        text = ""
        confidence_sum = 0
        count = 0
        
        for idx in max_indices:
            if idx < len(self.characters) and idx != prev_char:
                text += self.characters[idx]
                confidence_sum += float(output[0, count, idx])
                count += 1
            prev_char = idx
        
        confidence = confidence_sum / max(count, 1)
        
        return text, confidence
    
    def post_process_vn(self, text):
        """
        Post-processing theo format biển số Việt Nam
        """
        if not text or len(text) < 7:
            return text
        
        # Remove '-' 
        text = text.replace('-', '')
        
        # Format: 2-3 số + 1 chữ + 4-5 số
        result = ""
        
        for i, char in enumerate(text):
            if i < 2:  # 2 ký tự đầu: số
                if char.isalpha():
                    # Convert letter to digit
                    digit_map = {'O': '0', 'I': '1', 'Z': '2', 'S': '5', 'B': '8'}
                    result += digit_map.get(char, '0')
                else:
                    result += char
            elif i == 2:  # Ký tự thứ 3: chữ
                if char.isdigit():
                    # Convert digit to letter
                    letter_map = {'0': 'O', '1': 'I', '5': 'S', '8': 'B'}
                    result += letter_map.get(char, 'A')
                else:
                    # Remove invalid letters
                    if char in ['I', 'O', 'Q', 'W']:
                        char = {'I': 'H', 'O': 'D', 'Q': 'C', 'W': 'V'}[char]
                    result += char
            else:  # Các ký tự sau: số
                if char.isalpha():
                    digit_map = {'O': '0', 'I': '1', 'Z': '2', 'S': '5', 'B': '8'}
                    result += digit_map.get(char, '0')
                else:
                    result += char
        
        return result
    
    def detect(self, image_path):
        """
        Full pipeline: detect + recognize
        """
        image = cv2.imread(image_path)
        if image is None:
            return None, None, "error", "Không thể đọc ảnh", 0
        
        output_image = image.copy()
        
        # Detect plates
        plates = self.detect_plates(image_path)
        
        if not plates:
            return output_image, None, "error", "Không phát hiện được biển số", 0
        
        best_text = None
        best_confidence = 0
        best_bbox = None
        
        for plate in plates:
            bbox = plate['bbox']
            plate_img = plate['image']
            det_conf = plate['confidence']
            
            # Recognize
            text, ocr_conf = self.recognize_text(plate_img)
            
            # Validate
            if self.validate_vn_plate(text):
                total_conf = (det_conf + ocr_conf) / 2
                if total_conf > best_confidence:
                    best_text = text
                    best_confidence = total_conf
                    best_bbox = bbox
        
        # Draw result
        if best_bbox:
            x1, y1, x2, y2 = best_bbox
            cv2.rectangle(output_image, (x1, y1), (x2, y2), (0, 255, 0), 3)
            
            if best_text:
                font_scale = min(x2-x1, y2-y1) / 100
                thickness = max(2, int(font_scale * 2))
                cv2.putText(output_image, best_text, (x1, y1 - 10),
                           cv2.FONT_HERSHEY_SIMPLEX, font_scale, (0, 255, 0), thickness)
        
        if best_text:
            status = "success"
            message = f"Nhận diện thành công - {best_text} ({best_confidence:.1%})"
        else:
            status = "error"
            message = "Không nhận diện được biển số đúng format"
        
        return output_image, best_text, status, message, best_confidence
    
    def validate_vn_plate(self, text):
        """Validate biển số Việt Nam"""
        if not text or len(text) < 7:
            return False
        
        # Check format: 2-3 digits + 1 letter + 4-5 digits
        if not text[:2].isdigit():
            return False
        
        # Find letter position
        letter_pos = -1
        for i in range(2, min(4, len(text))):
            if text[i].isalpha():
                letter_pos = i
                break
        
        if letter_pos == -1:
            return False
        
        # Check suffix is digits
        suffix = text[letter_pos + 1:]
        if not suffix.isdigit() or len(suffix) < 4:
            return False
        
        return True


# ============================================
# Cách sử dụng trong app.py
# ============================================

"""
THAY THẾ TRONG app.py:

from models.license_plate_detector import LicensePlateDetector

THÀNH:

from models.ai_license_plate_detector import AILicensePlateDetector

# Khởi tạo
detector = AILicensePlateDetector()

# Sử dụng như cũ
output_image, text, status, message, confidence = detector.detect(image_path)
"""

if __name__ == "__main__":
    print("=" * 60)
    print("🔗 HƯỚNG DẪN TÍCH HỢP VÀO FLASK")
    print("=" * 60)
    print("""
    BƯỚC 1: Copy file này vào models/
    cp train/scripts/integrate_models.py models/ai_license_plate_detector.py
    
    BƯỚC 2: Sửa app.py
    
    # Dòng cũ:
    from models.license_plate_detector import LicensePlateDetector
    detector = LicensePlateDetector()
    
    # Dòng mới:
    from models.ai_license_plate_detector import AILicensePlateDetector
    detector = AILicensePlateDetector()
    
    BƯỚC 3: Restart Flask server
    python app.py
    
    ✅ XONG! Giờ sẽ dùng trained models thay vì EasyOCR
    """)
