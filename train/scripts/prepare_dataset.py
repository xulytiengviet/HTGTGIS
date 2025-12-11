"""
SCRIPT 1: CHUẨN BỊ DATASET CHO YOLOV8
Tự động copy ảnh và tạo label file cho YOLO format
"""

import os
import shutil
from pathlib import Path

def setup_yolo_dataset():
    """
    Hướng dẫn chuẩn bị dataset cho YOLOv8
    """
    
    print("=" * 60)
    print("HƯỚNG DẪN CHUẨN BỊ DATASET YOLO")
    print("=" * 60)
    
    base_path = Path(__file__).parent.parent
    dataset_path = base_path / "yolov8" / "dataset"
    
    print(f"\n📂 Dataset path: {dataset_path}")
    print("\n📝 BƯỚC 1: Chuẩn bị ảnh")
    print("-" * 60)
    print("1. Tìm 8 file .jpg trong thư mục TestCK/")
    print("2. Copy vào: train/yolov8/dataset/images/train/")
    print("3. Chia dataset:")
    print("   - Train: 6 ảnh vào images/train/")
    print("   - Val: 2 ảnh vào images/val/")
    
    print("\n📝 BƯỚC 2: Tạo label file (QUAN TRỌNG!)")
    print("-" * 60)
    print("Label format YOLO: <class_id> <x_center> <y_center> <width> <height>")
    print("Tất cả giá trị normalized (0-1)")
    print("")
    print("Ví dụ: image1.jpg → cần tạo image1.txt với nội dung:")
    print("0 0.5 0.6 0.3 0.15")
    print("└─ class_id=0 (license_plate), tọa độ center và kích thước")
    
    print("\n🛠️ CÁCH TẠO LABEL:")
    print("-" * 60)
    print("Dùng tool: https://www.makesense.ai/")
    print("1. Upload ảnh")
    print("2. Vẽ bounding box quanh biển số")
    print("3. Export YOLO format")
    print("4. Save file .txt vào labels/train/ hoặc labels/val/")
    
    print("\n📁 CẤU TRÚC CUỐI CÙNG:")
    print("-" * 60)
    print("""
    yolov8/dataset/
    ├── images/
    │   ├── train/
    │   │   ├── img1.jpg
    │   │   ├── img2.jpg
    │   │   └── ...
    │   └── val/
    │       ├── img7.jpg
    │       └── img8.jpg
    └── labels/
        ├── train/
        │   ├── img1.txt  (0 0.5 0.6 0.3 0.15)
        │   ├── img2.txt
        │   └── ...
        └── val/
            ├── img7.txt
            └── img8.txt
    """)
    
    print("\n✅ SAU KHI HOÀN THÀNH:")
    print("-" * 60)
    print("Chạy: python train_yolo.py")
    print("=" * 60)
    
    # Tạo file mẫu
    sample_label = dataset_path / "labels" / "train" / "sample.txt"
    sample_label.parent.mkdir(parents=True, exist_ok=True)
    
    with open(sample_label, 'w') as f:
        f.write("# Format: <class_id> <x_center> <y_center> <width> <height>\n")
        f.write("# Ví dụ: 0 0.5 0.6 0.3 0.15\n")
        f.write("# Xóa dòng này và thay bằng tọa độ thực\n")
        f.write("0 0.5 0.6 0.3 0.15\n")
    
    print(f"\n✅ Đã tạo file mẫu: {sample_label}")
    print("Bạn có thể tham khảo format trong file này!")

if __name__ == "__main__":
    setup_yolo_dataset()
