"""
SCRIPT 2: TRAIN YOLOV8 CHO LICENSE PLATE DETECTION
Tự động train model phát hiện biển số xe
"""

import os
from pathlib import Path
from ultralytics import YOLO
import torch

def train_yolo_model():
    """
    Train YOLOv8 model để phát hiện biển số xe
    """
    
    print("=" * 60)
    print("🚀 BẮT ĐẦU TRAIN YOLOV8 - LICENSE PLATE DETECTION")
    print("=" * 60)
    
    # Kiểm tra GPU
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f"\n💻 Device: {device}")
    if device == 'cuda':
        print(f"   GPU: {torch.cuda.get_device_name(0)}")
    
    # Đường dẫn
    base_path = Path(__file__).parent.parent
    dataset_yaml = base_path / "yolov8" / "dataset.yaml"
    output_dir = base_path / "yolov8" / "runs"
    
    print(f"\n📂 Dataset config: {dataset_yaml}")
    print(f"📂 Output directory: {output_dir}")
    
    # Kiểm tra dataset
    if not dataset_yaml.exists():
        print("\n❌ ERROR: Không tìm thấy dataset.yaml!")
        print("Vui lòng chạy: python prepare_dataset.py trước")
        return
    
    # Load pretrained model
    print("\n📥 Loading YOLOv8 pretrained model...")
    model = YOLO('yolov8n.pt')  # YOLOv8 nano (nhẹ nhất, phù hợp dataset nhỏ)
    
    # Training parameters
    print("\n⚙️ TRAINING PARAMETERS:")
    print("-" * 60)
    
    params = {
        'data': str(dataset_yaml),
        'epochs': 100,           # Số epoch (có thể tăng nếu muốn)
        'imgsz': 640,            # Kích thước ảnh input
        'batch': 8,              # Batch size (giảm nếu thiếu RAM)
        'device': device,
        'project': str(output_dir),
        'name': 'license_plate_detector',
        'exist_ok': True,
        
        # Optimization
        'patience': 20,          # Early stopping patience
        'save': True,
        'save_period': 10,       # Save checkpoint mỗi 10 epochs
        
        # Augmentation (tăng cường dữ liệu)
        'hsv_h': 0.015,          # Hue augmentation
        'hsv_s': 0.7,            # Saturation
        'hsv_v': 0.4,            # Value
        'degrees': 10,           # Rotation
        'translate': 0.1,        # Translation
        'scale': 0.5,            # Scale
        'shear': 0.0,            # Shear
        'perspective': 0.0,      # Perspective
        'flipud': 0.0,           # Flip up-down (không flip biển số)
        'fliplr': 0.5,           # Flip left-right
        'mosaic': 1.0,           # Mosaic augmentation
        'mixup': 0.0,            # Mixup augmentation
    }
    
    for key, value in params.items():
        if key != 'data':
            print(f"   {key}: {value}")
    
    # Start training
    print("\n🔥 BẮT ĐẦU TRAINING...")
    print("=" * 60)
    print("⏰ Thời gian dự kiến: 10-30 phút (tùy GPU/CPU)")
    print("📊 Bạn có thể theo dõi loss/metrics trong console")
    print("=" * 60)
    
    try:
        results = model.train(**params)
        
        print("\n" + "=" * 60)
        print("✅ TRAINING HOÀN THÀNH!")
        print("=" * 60)
        
        # Lưu model
        best_model_path = output_dir / "license_plate_detector" / "weights" / "best.pt"
        final_model_path = Path(__file__).parent.parent.parent / "models" / "trained" / "yolov8_lp.pt"
        
        if best_model_path.exists():
            final_model_path.parent.mkdir(parents=True, exist_ok=True)
            import shutil
            shutil.copy(best_model_path, final_model_path)
            print(f"\n✅ Model đã lưu tại: {final_model_path}")
        
        print("\n📊 KẾT QUẢ TRAINING:")
        print("-" * 60)
        print(f"   Best model: {best_model_path}")
        print(f"   Training logs: {output_dir / 'license_plate_detector'}")
        
        print("\n🎯 BƯỚC TIẾP THEO:")
        print("-" * 60)
        print("1. Kiểm tra results: tensorboard --logdir runs/")
        print("2. Test model: python test_yolo.py")
        print("3. Crop biển số: python crop_plates.py")
        print("4. Train OCR: python train_ocr.py")
        
    except Exception as e:
        print(f"\n❌ LỖI TRAINING: {e}")
        print("\nGỢI Ý KHẮC PHỤC:")
        print("- Kiểm tra dataset có đúng format không")
        print("- Giảm batch size nếu thiếu RAM")
        print("- Kiểm tra label files có đúng không")

def validate_model():
    """
    Validate model sau khi train
    """
    print("\n" + "=" * 60)
    print("🔍 VALIDATE MODEL")
    print("=" * 60)
    
    base_path = Path(__file__).parent.parent
    model_path = base_path / "yolov8" / "runs" / "license_plate_detector" / "weights" / "best.pt"
    dataset_yaml = base_path / "yolov8" / "dataset.yaml"
    
    if not model_path.exists():
        print("❌ Chưa có model. Vui lòng train trước!")
        return
    
    model = YOLO(str(model_path))
    results = model.val(data=str(dataset_yaml))
    
    print("\n📊 VALIDATION METRICS:")
    print("-" * 60)
    print(f"   mAP50: {results.box.map50:.4f}")
    print(f"   mAP50-95: {results.box.map:.4f}")
    print(f"   Precision: {results.box.mp:.4f}")
    print(f"   Recall: {results.box.mr:.4f}")

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == 'validate':
        validate_model()
    else:
        train_yolo_model()
