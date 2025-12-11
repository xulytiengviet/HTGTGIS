"""
SCRIPT 3: CROP BIỂN SỐ TỪ ẢNH ĐÃ DETECT
Tự động crop biển số để làm dataset cho OCR
"""

import cv2
import os
from pathlib import Path
from ultralytics import YOLO
import numpy as np

def crop_license_plates():
    """
    Sử dụng YOLOv8 đã train để crop biển số từ ảnh
    """
    
    print("=" * 60)
    print("✂️ CROP BIỂN SỐ CHO DATASET OCR")
    print("=" * 60)
    
    base_path = Path(__file__).parent.parent
    model_path = base_path.parent / "models" / "trained" / "yolov8_lp.pt"
    
    # Kiểm tra model
    if not model_path.exists():
        model_path = base_path / "yolov8" / "runs" / "license_plate_detector" / "weights" / "best.pt"
        
    if not model_path.exists():
        print("❌ Không tìm thấy trained model!")
        print("Vui lòng train YOLOv8 trước: python train_yolo.py")
        return
    
    print(f"✅ Model: {model_path}")
    
    # Load model
    model = YOLO(str(model_path))
    
    # Input/Output directories
    input_dir = base_path / "yolov8" / "dataset" / "images" / "train"
    output_dir = base_path / "ocr" / "dataset" / "images"
    output_dir.mkdir(parents=True, exist_ok=True)
    
    print(f"📂 Input: {input_dir}")
    print(f"📂 Output: {output_dir}")
    
    # Lấy tất cả ảnh
    image_files = list(input_dir.glob("*.jpg")) + list(input_dir.glob("*.png"))
    
    if not image_files:
        print("\n❌ Không tìm thấy ảnh trong dataset!")
        return
    
    print(f"\n🖼️ Tìm thấy {len(image_files)} ảnh")
    print("\n⚙️ Bắt đầu crop biển số...")
    print("-" * 60)
    
    cropped_count = 0
    
    for img_path in image_files:
        print(f"\nXử lý: {img_path.name}")
        
        # Detect - Confidence vừa phải để tránh false positive
        results = model(str(img_path), conf=0.15)
        
        # Đọc ảnh
        image = cv2.imread(str(img_path))
        
        # Crop từng biển số
        for idx, result in enumerate(results):
            boxes = result.boxes
            
            for box_idx, box in enumerate(boxes):
                # Lấy tọa độ
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf = float(box.conf[0])
                
                print(f"   Biển số {box_idx + 1}: confidence={conf:.2f}")
                
                # Crop
                plate_crop = image[y1:y2, x1:x2]
                
                # Resize về kích thước chuẩn (tùy chọn)
                height, width = plate_crop.shape[:2]
                if height > 0 and width > 0:
                    # Resize để height = 64px (chuẩn cho OCR)
                    new_height = 64
                    new_width = int(width * (new_height / height))
                    plate_crop = cv2.resize(plate_crop, (new_width, new_height))
                    
                    # Lưu
                    output_name = f"{img_path.stem}_plate_{idx}_{box_idx}.jpg"
                    output_path = output_dir / output_name
                    cv2.imwrite(str(output_path), plate_crop)
                    cropped_count += 1
                    print(f"   ✅ Saved: {output_name}")
    
    print("\n" + "=" * 60)
    print(f"✅ HOÀN THÀNH! Đã crop {cropped_count} biển số")
    print("=" * 60)
    print(f"\n📂 Biển số đã crop: {output_dir}")
    print("\n🎯 BƯỚC TIẾP THEO:")
    print("-" * 60)
    print("1. Kiểm tra ảnh biển số đã crop")
    print("2. Tạo file label (text) cho mỗi ảnh:")
    print("   Ví dụ: img_plate_0_0.jpg → img_plate_0_0.txt (nội dung: '51H12345')")
    print("3. Chạy: python train_ocr.py")

def create_ocr_labels_guide():
    """
    Hướng dẫn tạo label cho OCR
    """
    print("\n" + "=" * 60)
    print("📝 HƯỚNG DẪN TẠO LABEL CHO OCR")
    print("=" * 60)
    
    base_path = Path(__file__).parent.parent
    ocr_dir = base_path / "ocr" / "dataset"
    
    print(f"\n📂 Thư mục: {ocr_dir}")
    print("\n🎯 CẦN LÀM:")
    print("-" * 60)
    print("1. Mở từng ảnh biển số trong: ocr/dataset/images/")
    print("2. Đọc ký tự trên biển số")
    print("3. Tạo file .txt cùng tên với nội dung là biển số")
    print("\nVí dụ:")
    print("   Ảnh: img1_plate_0_0.jpg (biển số: 51H12345)")
    print("   Tạo: img1_plate_0_0.txt (nội dung: 51H12345)")
    print("\n⚠️ LƯU Ý:")
    print("   - Viết hoa tất cả: 51H12345 (ĐÚNG), 51h12345 (SAI)")
    print("   - Không có khoảng trắng")
    print("   - Chính xác 100%")

if __name__ == "__main__":
    crop_license_plates()
    create_ocr_labels_guide()
