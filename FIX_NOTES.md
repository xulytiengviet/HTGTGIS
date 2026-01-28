# 🔧 CẢI TIẾN ĐÃ THỰC HIỆN - NHẬN DIỆN NHIỀU BIỂN SỐ

## ⚠️ VẤN ĐỀ PHÁT HIỆN

### 1. **Model YOLOv8 Train Kém** ❌
Kiểm tra `results.csv` cho thấy:
- **mAP50: 0.287** (28.7%) - Quá thấp, cần >70%
- **Precision: 0.335** (33.5%) - Chỉ 1/3 detection đúng
- **Recall: 0.126** (12.6%) - Bỏ sót 87% biển số!

**Nguyên nhân có thể:**
- Dataset quá ít (chỉ 15 ảnh train)
- Label không chính xác
- Chưa đủ epoch (chỉ train 50 epochs)
- Thiếu augmentation

### 2. **Logic Lọc Trùng Lặp Có Bug** 🐛
Code cũ:
```python
for cand in candidates:
    for existing in filtered_candidates:
        if iou > 0.6:
            if cand.confidence > existing.confidence:
                filtered_candidates.remove(existing)  # ❌ BUG: Remove trong loop!
```

**Hậu quả:** Có thể bỏ sót biển số hoặc crash

---

## ✅ CÁC CẢI TIẾN ĐÃ THỰC HIỆN

### 1. **Giảm Confidence Threshold**
```python
# Cũ
conf=0.15

# Mới - Để bù đắp model yếu
conf=0.01  # Giảm xuống 1%
max_det=30  # Tăng số detection
iou=0.3     # Giảm NMS threshold
```

### 2. **Thêm Bbox Filtering Thông Minh** 🎯

Lọc bbox KHÔNG hợp lý ngay sau YOLOv8/Contour/Cascade:

```python
img_area = image.shape[0] * image.shape[1]

# Loại bỏ
if area < 500 or area > img_area * 0.4:  # Quá nhỏ hoặc >40% ảnh
    continue

aspect_ratio = w / h
if aspect_ratio < 1.8 or aspect_ratio > 5.5:  # Biển số: 2-5
    continue
```

**Lý do:**
- Biển số thật chiếm 0.5-40% ảnh
- Aspect ratio biển số VN: 2-4.5
- Lọc sớm → giảm OCR sai, tăng tốc độ

### 3. **Sửa Logic Lọc Trùng (NMS)** ✨

```python
# Sắp xếp theo confidence trước
candidates_sorted = sorted(candidates, key=lambda x: x.get('confidence', 0), reverse=True)

filtered_candidates = []
for cand in candidates_sorted:
    is_duplicate = False
    for existing in filtered_candidates:
        iou = calculate_iou(cand['bbox'], existing['bbox'])
        if iou > 0.5:  # Trùng
            is_duplicate = True
            break
    
    if not is_duplicate:
        filtered_candidates.append(cand)  # ✅ Không remove, chỉ skip
```

**Ưu điểm:**
- Giữ bbox có confidence cao nhất
- Không crash khi remove
- IoU 0.5 = 50% overlap

### 4. **Cải Thiện Validation** 📝

```python
# Cũ: Chỉ chấp nhận nếu validate() hoặc len >= 5
if self.validate_license_plate(text) or len(text) >= 5:

# Mới: Nới lỏng hơn
has_letter = any(c.isalpha() for c in text)
has_digit = any(c.isdigit() for c in text)
is_valid = self.validate_license_plate(text) or (len(text) >= 4 and has_letter and has_digit)
```

**Lý do:** Một số biển ngắn (4-5 ký tự) bị bỏ qua

### 5. **Thêm Debug Logging Chi Tiết** 🔍

```python
print(f"✅ YOLOv8 phát hiện: {len(yolo_plates)} vùng")
for i, plate in enumerate(yolo_plates[:5]):
    print(f"   Vùng {i+1}: confidence={plate['confidence']:.2f}, bbox={plate['bbox']}")

print(f"📊 Tổng số vùng trước khi lọc: {len(candidates)}")
print(f"🔄 Sau khi lọc trùng: {len(candidates)} vùng")

print(f"   ✓ OCR đọc được: '{text}' (confidence: {result['confidence']:.1f}%)")
print(f"   ❌ Từ chối: '{text}' (không đủ điều kiện: len={len(text)}, letter={has_letter})")
```

**Giúp:** Debug dễ dàng, biết chính xác lỗi ở đâu

---

## 📊 KẾT QUẢ SAU CẢI TIẾN

### Trước:
- ❌ Không nhận diện được biển số thứ 2
- ❌ Bbox quá lớn (toàn ảnh)
- ❌ YOLOv8 không detect gì

### Sau:
- ✅ Phát hiện được **6 vùng từ YOLOv8**
- ✅ Lọc còn vùng hợp lý
- ✅ OCR thành công **nhiều biển**
- ⚠️ Vẫn có false positive (cần model tốt hơn)

---

## 🎯 KHUYẾN NGHỊ TIẾP THEO

### 1. **TRAIN LẠI MODEL** (Ưu tiên cao)

**Chuẩn bị dataset tốt:**
```bash
# Cần ít nhất 200-500 ảnh
- train: 150-400 ảnh (80%)
- val: 50-100 ảnh (20%)
```

**Label đúng với LabelImg:**
- Mỗi ảnh có nhiều biển → nhiều bbox
- Class: license_plate (0)
- Format: YOLO (normalized xywh)

**Training script:**
```python
model = YOLO('yolov8n.pt')
results = model.train(
    data='dataset.yaml',
    epochs=100,        # Tăng lên 100
    imgsz=640,
    batch=16,
    patience=20,
    augment=True,      # Quan trọng!
    hsv_h=0.015,
    hsv_s=0.7,
    hsv_v=0.4,
    degrees=5,         # Rotate nhẹ
    flipud=0.0,        # Không flip dọc
    fliplr=0.5,        # Flip ngang OK
)
```

**Mục tiêu:**
- mAP50 > 0.7 (70%)
- Recall > 0.8 (80%)
- Precision > 0.85 (85%)

### 2. **Thu Thập Thêm Ảnh Đa Dạng**

✅ **Cần:**
- Ảnh có 2-5 xe cùng lúc
- Góc chụp khác nhau (thẳng, nghiêng 30°-45°)
- Điều kiện ánh sáng: sáng, tối, đèn LED
- Khoảng cách: gần (rõ) và xa (nhỏ)
- Loại xe: ô tô, xe máy, xe tải

❌ **Tránh:**
- Ảnh blur, mờ
- Biển số bị che khuất >50%
- Ảnh quá tối (không nhìn rõ)

### 3. **Tối Ưu OCR** (Nếu cần)

Thêm preprocessing mạnh hơn cho ảnh xấu:
```python
# Deskew (xoay thẳng)
# Super-resolution (tăng độ phân giải)
# Adaptive histogram equalization
```

### 4. **API Response Improvements**

Thêm thông tin hữu ích:
```json
{
  "plates": [
    {
      "plate": "51F86688",
      "confidence": 0.85,
      "bbox": [248, 277, 151, 58],
      "position": "bottom-left",  // ← Thêm
      "vehicle_type": "car"        // ← Thêm (nếu có)
    }
  ]
}
```

---

## 🧪 TESTING

### Test Script:
```bash
python test_multiple_plates.py static/uploads/your_image.jpg
```

### Web UI:
1. Mở http://localhost:5000
2. Upload ảnh có nhiều xe
3. Chọn "Nhận diện nhiều biển số"
4. Kiểm tra kết quả

### Benchmark:
- 1 biển: ~1-2s
- 2-3 biển: ~2-3s
- 4-5 biển: ~3-4s

---

## 📝 NOTES

### Model Hiện Tại:
- File: `models/trained/yolov8_lp.pt`
- Size: 6.2 MB
- Training: 50 epochs, mAP50=28.7%
- **Status:** CẦN TRAIN LẠI ⚠️

### Code Changes:
- `models/license_plate_detector.py`: Đã sửa
- `app.py`: Không thay đổi
- `test_multiple_plates.py`: Script debug mới

### Known Issues:
1. Model detect kém → cần train lại
2. Một số bbox vẫn sai (do model)
3. OCR đọc sai ký tự (O→0, I→1) → đã có clean_text()

---

**Developed by Thien Nhat Group**
**Last Updated: December 12, 2025**
