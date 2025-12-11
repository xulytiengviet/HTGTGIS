# 🚀 Hệ Thống Nhận Diện Biển Số Xe – Web AI Plate Recognition

Ứng dụng web giúp **nhận diện biển số xe máy và ô tô từ ảnh** bằng cách kết hợp **YOLOv8 (Object Detection)** và **EasyOCR (Text Recognition)**, tối ưu cho **biển số Việt Nam** nhưng vẫn hỗ trợ tốt nhiều định dạng biển số khác.

## 🔍 Tổng Quan

- Giao diện web hiện đại, dễ sử dụng, chỉ cần **upload 1 lần** để phân tích.
- Backend sử dụng **Flask**, **OpenCV**, **YOLOv8**, **EasyOCR**.
- Hệ thống gồm 2 phần chính:
   - **Web nhận diện** (thư mục gốc `TestCK/`).
   - **Module training** (trong thư mục `train/`) để tự huấn luyện lại model YOLO.

---

## ✨ Tính Năng Chính

- 🎯 **Nhận diện tự động biển số xe**
   - Tự phát hiện vị trí biển số bằng **YOLOv8**.
   - Dự phòng thêm bằng **Contour + Morphology** (OpenCV) nếu YOLO bỏ sót.

- 🔤 **Đọc ký tự biển số bằng EasyOCR**
   - Hỗ trợ **biển số Việt Nam** (format 2–3 số + 1 chữ + 4–5 số).
   - Chấp nhận cả **biển số quốc tế** (miễn là có chữ + số).
   - Tự động sửa một số lỗi OCR thường gặp (O↔0, I↔1, B↔8,...).

- 🖼️ **Xử lý ảnh thông minh**
   - Tiền xử lý chuyên cho **biển số phản quang** (nền trắng/vàng, chữ đen).
   - Tăng kích thước, cân bằng sáng, tăng tương phản, lọc nhiễu.
   - Thử nhiều kiểu threshold (Otsu, adaptive) và chọn kết quả tốt nhất.

- 💻 **Giao diện web thân thiện**
   - Kéo–thả hoặc chọn file từ máy.
   - Xem **ảnh gốc** và **ảnh đã khoanh vùng biển số**.
   - Hiển thị: biển số đọc được + phần trăm độ tin cậy.

- 📡 **API RESTful**
   - `/api/upload`: upload ảnh và nhận kết quả JSON.
   - `/api/history`: xem nhanh danh sách ảnh kết quả gần đây.

---

## 🛠️ Công Nghệ Sử Dụng

### Backend

- **Python 3.12+** (dùng virtualenv `.venv` trong project).
- **Flask** – Web framework.
- **OpenCV** – Xử lý ảnh, contour, morphology.
- **YOLOv8 (ultralytics)** – Phát hiện vùng biển số.
- **EasyOCR** – Nhận diện ký tự.
- **NumPy** – Tính toán ma trận.

### Frontend

- **HTML5 / Jinja2** – Template `index.html`.
- **CSS3** – `static/css/style.css`, layout hiện đại, responsive.
- **JavaScript (ES6)** – `static/js/main.js`, xử lý upload, preview, gọi API.

---

## 📁 Cấu Trúc Thư Mục Chính

```bash
TestCK/
├── app.py                      # Flask web server
├── config.py                   # Cấu hình chung
├── requirements.txt            # Thư viện chạy web
├── yolov8n.pt                  # YOLOv8 base (có thể không dùng)
├── models/
│   ├── __init__.py
│   ├── license_plate_detector.py   # Logic phát hiện + OCR biển số
│   └── trained/
│       └── yolov8_lp.pt        # Model YOLOv8 đã huấn luyện cho biển số
├── templates/
│   └── index.html              # Giao diện web chính
├── static/
│   ├── css/
│   │   └── style.css           # Style giao diện
│   ├── js/
│   │   └── main.js             # Logic frontend (upload, gọi API,...)
│   ├── images/                 # Ảnh giao diện (logo, background,...)
│   └── uploads/                # Ảnh user upload + ảnh kết quả (có thể xóa định kỳ)
└── train/                      # Phần training YOLO (dataset, script huấn luyện)
```

---

## 📋 Yêu Cầu Hệ Thống

- **OS**: Windows / Linux / macOS.
- **Python**: 3.10+ (project hiện đang dùng 3.12 trong `.venv`).
- **RAM**: tối thiểu 4GB (khuyến nghị 8GB nếu train model).
- **GPU**: không bắt buộc, nhưng có sẽ **nhanh hơn rất nhiều** khi dùng YOLO/EasyOCR.

---

## 🚀 Cài Đặt & Chạy Ứng Dụng

### 1. Tạo & kích hoạt virtualenv (khuyến nghị)

```bash
cd TestCK
python -m venv .venv
.venv\Scripts\activate
```

### 2. Cài thư viện cần thiết

```bash
pip install -r requirements.txt
```

Nếu thiếu `ultralytics`, `easyocr` hoặc `opencv-python`, cài thêm:

```bash
pip install ultralytics easyocr opencv-python
```

### 3. Chạy web server

```bash
python app.py
```

Console sẽ hiển thị:

```text
Server đang chạy tại: http://localhost:5000
```

### 4. Mở trình duyệt

Truy cập: **http://localhost:5000**

---

## 💡 Hướng Dẫn Sử Dụng Giao Diện Web

1. **Mở trang web**: `http://localhost:5000`.
2. **Chọn ảnh biển số**:
    - Click nút **“Chọn ảnh từ máy”** hoặc kéo–thả trực tiếp vào vùng upload.
    - Hỗ trợ: `JPG`, `JPEG`, `PNG`, `BMP` (≤ 16MB).
3. **Nhận diện**:
    - Sau khi chọn ảnh, nhấn nút **“Nhận diện biển số”**.
    - Hệ thống sẽ:
       - Lưu ảnh vào `static/uploads/`.
       - Dùng **YOLOv8** tìm vùng biển số.
       - Crop vùng đó, tiền xử lý và đưa vào **EasyOCR** để đọc text.
4. **Xem kết quả**:
    - Hiển thị **biển số đọc được**.
    - Hiển thị **độ tin cậy (%)**.
    - Hiển thị **ảnh kết quả** với vùng biển số được khoanh khung.
5. **Thử ảnh khác**:
    - Upload ảnh mới – không cần reload lại trang.

> Lưu ý: thư mục `static/uploads/` chỉ là nơi chứa ảnh tạm; có thể xóa định kỳ để tiết kiệm dung lượng.

---

## 🌐 API Sử Dụng Trong Hệ Thống

### 1. `POST /api/upload`

Upload ảnh và trả về kết quả nhận diện.

**Request**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: field `file` chứa ảnh.

**Response (ví dụ)**

```json
{
   "status": "success",
   "message": "Nhận diện thành công - Biển số: 30A77777 (Độ tin cậy: 67.1%)",
   "license_plate": "30A77777",
   "confidence": 67.1,
   "original_image": "/static/uploads/20251211_234001_5.jpg",
   "result_image": "/static/uploads/result_20251211_234001_5.jpg",
   "result_image_base64": "..."
}
```

### 2. `GET /api/history`

Trả về danh sách tối đa 10 ảnh kết quả gần nhất.

```json
{
   "status": "success",
   "history": [
      {
         "filename": "result_20251211_234001_5.jpg",
         "url": "/static/uploads/result_20251211_234001_5.jpg",
         "timestamp": "20251211"
      }
   ]
}
```

### 3. `GET /health`

Endpoint kiểm tra sức khỏe server:

```json
{
   "status": "healthy",
   "message": "Server đang hoạt động"
}
```

---

## 🔬 Chi Tiết Kỹ Thuật Nhận Diện

Toàn bộ logic nằm trong `models/license_plate_detector.py`.

### 1. Phát hiện vùng biển số

- **YOLOv8 (`yolov8_lp.pt`)**:
   - Là phương pháp chính để tìm bounding box của biển số.
   - Trả về nhiều candidate; chọn những box có **confidence cao nhất**.

- **Contour + Morphology (OpenCV)** – fallback:
   - Dùng Canny + contour + tỉ lệ khung hình để suy đoán vùng biển số khi YOLO không chắc chắn.

### 2. Tiền xử lý vùng biển số

- Chuyển sang grayscale.
- Resize để chiều cao vùng biển số ≥ 120px.
- Lọc nhiễu (FastNlMeansDenoising).
- Tăng tương phản (CLAHE, equalizeHist).
- Blur nhẹ, rồi áp dụng:
   - Otsu threshold.
   - Adaptive mean & Gaussian threshold.
- Thực hiện **morphology close + open** để nối/ làm sạch ký tự.

### 3. OCR & Hậu xử lý

- Gọi **EasyOCR** trên nhiều phiên bản ảnh tiền xử lý.
- Ghép các box theo thứ tự **trái → phải** dựa trên tọa độ.
- `clean_text()`:
   - Loại bỏ text nhiễu (tên hãng xe, chữ trang trí…).
   - Chỉ giữ `[A-Z0-9]`.
   - Áp dụng mapping sửa lỗi: `O→0`, `I→1`, `Z→2`, `S→5`, `G→6`, `B→8`,…
   - Ưu tiên match pattern biển số Việt Nam: `\d{2,3}[A-Z]\d{4,5}`.
   - Nếu không match, vẫn giữ kết quả hợp lệ cho biển số quốc tế.

---

## ⚙️ Cấu Hình Quan Trọng

Trong `config.py` và `app.py`:

```python
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB
app.config['ALLOWED_EXTENSIONS'] = {'png', 'jpg', 'jpeg', 'bmp', 'gif'}
```

Bạn có thể chỉnh:
- **Kích thước tối đa file**.
- **Định dạng ảnh cho phép**.
- **Đường dẫn thư mục uploads**.

---

## 🧪 Kiểm Thử & Debug

- Các script test (nếu còn trong project):
   - `test_yolo_integration.py`: kiểm tra YOLOv8 + EasyOCR trên tập ảnh mẫu.
   - `test_clean_text.py`: kiểm tra logic làm sạch biển số.
- Có thể xóa các file test này khi deploy production để giảm dung lượng.

Chạy test tích hợp (nếu còn script):

```bash
python test_yolo_integration.py
```

---

## 🐛 Lỗi Thường Gặp & Cách Khắc Phục

- **Không nhận diện được biển số**:
   - Ảnh mờ, rung, bị chói hoặc quá tối.
   - Biển số bị che khuất, bẩn, hoặc quá nhỏ trong ảnh.
   - Thử chụp gần hơn, rõ hơn, thẳng góc hơn.

- **Lần đầu chạy rất chậm**:
   - EasyOCR tải model về máy; lần sau sẽ nhanh hơn.

- **Lỗi thiếu thư viện**:
   - Chạy lại: `pip install -r requirements.txt`.

---

## 🚀 Gợi Ý Nâng Cấp Trong Tương Lai

- Thêm **nhận diện video / webcam thời gian thực**.
- Lưu lịch sử nhận diện vào **database (SQLite/PostgreSQL)**.
- Thêm trang **dashboard thống kê**: số lượng xe, loại biển số, thời gian,…
- Deploy lên **cloud (Render, Railway, Azure, AWS, GCP)**.

---

**Dự án phù hợp cho báo cáo môn học, demo AI/Computer Vision và làm nền tảng để phát triển hệ thống giám sát giao thông thông minh.**

