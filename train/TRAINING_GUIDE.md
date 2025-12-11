# ============================================
# CHECKLIST: LÀM THEO TỪNG BƯỚC ĐỂ TRAIN THÀNH CÔNG
# ============================================

## 📋 PHẦN 1: SETUP MÔI TRƯỜNG (5-10 phút)

### Bước 1.1: Cài đặt dependencies
```bash
cd train
pip install -r requirements_train.txt
```

### Bước 1.2: Kiểm tra GPU (tùy chọn)
```bash
python -c "import torch; print(f'GPU available: {torch.cuda.is_available()}')"
```

---

## 📋 PHẦN 2: CHUẨN BỊ DATASET YOLO (30-60 phút)

### Bước 2.1: Chạy script hướng dẫn
```bash
cd scripts
python prepare_dataset.py
```

### Bước 2.2: Copy 8 ảnh .jpg
- Tìm 8 file ảnh xe trong TestCK/
- Copy 6 ảnh vào: `train/yolov8/dataset/images/train/`
- Copy 2 ảnh vào: `train/yolov8/dataset/images/val/`

### Bước 2.3: Tạo label file (QUAN TRỌNG!)
**Tool online**: https://www.makesense.ai/

Các bước:
1. Upload ảnh lên makesense.ai
2. Chọn "Object Detection"
3. Add class: "license_plate"
4. Vẽ bounding box quanh biển số
5. Export → YOLO format
6. Download file .txt
7. Đặt file .txt vào `labels/train/` hoặc `labels/val/`

**Ví dụ label file** (img1.txt):
```
0 0.5 0.6 0.3 0.15
```
(class=0, x_center=0.5, y_center=0.6, width=0.3, height=0.15 - tất cả normalized 0-1)

### Bước 2.4: Kiểm tra cấu trúc
```
yolov8/dataset/
├── images/
│   ├── train/ (6 ảnh)
│   └── val/ (2 ảnh)
└── labels/
    ├── train/ (6 file .txt)
    └── val/ (2 file .txt)
```

✅ Checklist:
- [ ] 6 ảnh trong images/train/
- [ ] 2 ảnh trong images/val/
- [ ] 6 file .txt trong labels/train/
- [ ] 2 file .txt trong labels/val/
- [ ] Tên file ảnh và label giống nhau (img1.jpg → img1.txt)

---

## 📋 PHẦN 3: TRAIN YOLOV8 (10-30 phút)

### Bước 3.1: Train model
```bash
cd scripts
python train_yolo.py
```

**Đợi training hoàn thành...** ☕

### Bước 3.2: Kiểm tra kết quả
- Model được lưu tại: `train/yolov8/runs/license_plate_detector/weights/best.pt`
- Copy to: `models/trained/yolov8_lp.pt`

### Bước 3.3: Validate (tùy chọn)
```bash
python train_yolo.py validate
```

✅ Checklist:
- [ ] Training chạy không lỗi
- [ ] Loss giảm dần qua các epoch
- [ ] File best.pt được tạo
- [ ] mAP > 0.5 (tốt cho dataset nhỏ)

---

## 📋 PHẦN 4: CROP BIỂN SỐ CHO OCR (5 phút)

### Bước 4.1: Crop biển số
```bash
python crop_plates.py
```

### Bước 4.2: Tạo label cho OCR (QUAN TRỌNG!)
- Mở thư mục: `train/ocr/dataset/images/`
- Xem từng ảnh biển số đã crop
- Tạo file .txt cùng tên với nội dung là biển số

**Ví dụ**:
- Ảnh: `img1_plate_0_0.jpg` (biển số: 51H12345)
- Tạo: `img1_plate_0_0.txt` (nội dung: `51H12345`)

### Bước 4.3: Kiểm tra
```
ocr/dataset/images/
├── img1_plate_0_0.jpg
├── img1_plate_0_0.txt (nội dung: 51H12345)
├── img2_plate_0_0.jpg
├── img2_plate_0_0.txt (nội dung: 30A98765)
└── ...
```

✅ Checklist:
- [ ] Có ít nhất 5-10 ảnh biển số đã crop
- [ ] Mỗi ảnh có file .txt tương ứng
- [ ] Nội dung .txt viết HOA, không khoảng trắng
- [ ] Biển số chính xác 100%

---

## 📋 PHẦN 5: TRAIN OCR MODEL (30-60 phút)

### Bước 5.1: Train CRNN
```bash
python train_ocr.py
```

**Đợi training hoàn thành...** ☕☕

### Bước 5.2: Kiểm tra kết quả
- Model được lưu tại: `train/ocr/models/crnn_best.pth`
- Copy to: `models/trained/crnn_ocr.pth`

✅ Checklist:
- [ ] Training chạy không lỗi
- [ ] Loss giảm dần
- [ ] File crnn_best.pth được tạo

---

## 📋 PHẦN 6: TEST VÀ TÍCH HỢP (10 phút)

### Bước 6.1: Test model
```bash
# Test 1 ảnh
python test_model.py ../yolov8/dataset/images/train/img1.jpg

# Test cả folder
python test_model.py ../yolov8/dataset/images/train/ --folder
```

### Bước 6.2: Tích hợp vào Flask
```bash
# Copy file integration
cp integrate_models.py ../../models/ai_license_plate_detector.py
```

### Bước 6.3: Sửa app.py
Mở `TestCK/app.py` và thay đổi:

```python
# Dòng cũ (dòng 8):
from models.license_plate_detector import LicensePlateDetector

# Thành dòng mới:
from models.ai_license_plate_detector import AILicensePlateDetector

# Dòng cũ (dòng 17):
detector = LicensePlateDetector()

# Thành dòng mới:
detector = AILicensePlateDetector()
```

### Bước 6.4: Chạy Flask
```bash
cd ../..  # Về TestCK/
python app.py
```

### Bước 6.5: Test trên web
- Mở: http://localhost:5000
- Upload ảnh xe
- Kiểm tra kết quả

✅ Checklist:
- [ ] Test model trên ảnh train → kết quả tốt
- [ ] Flask chạy không lỗi
- [ ] Web nhận diện được biển số
- [ ] Độ chính xác cao hơn EasyOCR

---

## 📋 PHẦN 7: TROUBLESHOOTING

### Lỗi 1: "Dataset rỗng"
→ Kiểm tra lại cấu trúc thư mục và label files

### Lỗi 2: "CUDA out of memory"
→ Giảm batch_size trong train_yolo.py hoặc train_ocr.py

### Lỗi 3: "No module named 'ultralytics'"
→ `pip install ultralytics`

### Lỗi 4: Loss không giảm
→ Kiểm tra label có đúng không, tăng epochs

### Lỗi 5: Nhận diện sai
→ Cần thêm data hoặc fine-tune augmentation parameters

---

## 📊 KẾT QUẢ MONG ĐỢI

Sau khi hoàn thành:
✅ YOLOv8 mAP > 0.7 (tốt cho 8 ảnh)
✅ OCR accuracy > 80% (tùy quality ảnh crop)
✅ Web nhận diện biển số Việt Nam chính xác
✅ Thời gian xử lý < 1 giây/ảnh

---

## 💡 TIPS

1. **Dataset nhỏ (8 ảnh)**: Tăng augmentation, giảm learning rate
2. **Cải thiện độ chính xác**: Thu thập thêm ảnh, label cẩn thận hơn
3. **Speed up**: Dùng YOLOv8n (nano), train ít epoch hơn
4. **Production**: Deploy với TorchServe hoặc ONNX Runtime

---

## 📞 HỖ TRỢ

Nếu gặp vấn đề, kiểm tra:
1. Console log có lỗi gì không
2. Dataset structure có đúng không
3. Label format có đúng không
4. Dependencies đã cài đủ chưa

---

**CHÚC BẠN TRAIN MODEL THÀNH CÔNG! 🚀**
