# 🎯 QUICK START - TRAIN TRONG 5 BƯỚC

## Bước 1: Cài đặt (5 phút)
```bash
cd train
pip install -r requirements_train.txt
```

## Bước 2: Chuẩn bị dataset YOLO (30 phút)
```bash
cd scripts
python prepare_dataset.py
```
- Copy 8 ảnh vào `yolov8/dataset/images/` (6 train, 2 val)
- Dùng https://www.makesense.ai/ tạo label
- Save file .txt vào `labels/`

## Bước 3: Train YOLOv8 (15 phút)
```bash
python train_yolo.py
```

## Bước 4: Crop & Label cho OCR (10 phút)
```bash
python crop_plates.py
```
- Tạo file .txt cho mỗi ảnh crop (nội dung: biển số)

## Bước 5: Train OCR & Tích hợp (30 phút)
```bash
python train_ocr.py
cp integrate_models.py ../../models/ai_license_plate_detector.py
```

Sửa `app.py`:
```python
from models.ai_license_plate_detector import AILicensePlateDetector
detector = AILicensePlateDetector()
```

**XONG!** 🎉

Chi tiết xem: `TRAINING_GUIDE.md`
