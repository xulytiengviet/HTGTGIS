# HỆ THỐNG NHẬN DIỆN BIỂN SỐ XE VIỆT NAM

## HTGTGIS Studio · C++17 và TypeScript

**[Quét ảnh và tra tỉnh, thành trên bản đồ](https://xulytiengviet.github.io/HTGTGIS/studio/)** · **[Hướng dẫn Studio](STUDIO.md)** · [Lõi C++](engine/raster.cpp) · [Giao diện](studio/index.html) · [Nguồn ảnh](studio/assets/ATTRIBUTION.md)

Trên Windows có Python 3, mở **HTGTGIS.cmd**. Để dùng EasyOCR chạy `python app.py` và vào [Studio trên máy](http://127.0.0.1:5000/studio/). Trang tĩnh xử lý trong trình duyệt, tự dò biển khi nhập ảnh, tra mã theo 34 tỉnh thành và cho phép chọn lại bốn góc, tạo bộ mẫu 90/180 ảnh và chấm dự đoán JSON. Dữ liệu tổng hợp dùng cho nghiên cứu, chưa đo hiệu năng camera thật.

## Tổng quan ứng dụng Flask gốc

Đây là một hệ thống nhận diện biển số xe tự động (ALPR - Automatic License Plate Recognition) được thiết kế đặc biệt cho biển số xe Việt Nam. Hệ thống sử dụng kỹ thuật Computer Vision kết hợp với công nghệ OCR hiện đại để đạt độ chính xác cao mà không cần phải huấn luyện deep learning model.

**Ngôn ngữ lập trình:** Python 3.10+  
**Framework:** Flask (Web), OpenCV (Computer Vision), EasyOCR (OCR)  
**Phiên bản:** 2.0.0 (28/01/2026)

## Đặc Điểm Nổi Bật

### Không Cần Huấn Luyện
- Khác với các giải pháp truyền thống yêu cầu hàng nghìn ảnh đã gán nhãn và nhiều giờ training trên GPU, hệ thống này hoạt động ngay lập tức sau khi cài đặt.
- Sử dụng kỹ thuật Computer Vision cổ điển kết hợp với EasyOCR pre-trained.
- Dễ dàng triển khai và bảo trì.

### Nhẹ và Nhanh
- Chạy tốt trên CPU thông thường, không bắt buộc GPU.
- Thời gian xử lý trung bình: 2-5 giây/ảnh.
- Tối ưu cho cả máy tính cá nhân và server.

### Hỗ Trợ Nhiều Loại Biển Số Việt Nam
- Biển xe máy: 59A-123.45
- Biển ô tô cũ: 30K1-12345
- Biển ô tô mới: 30K-12345
- Tự động nhận diện và sửa lỗi theo quy định Việt Nam.

### Giao Diện Web Thân Thiện
- Upload ảnh bằng cách kéo thả hoặc chọn file.
- Xem trước ảnh trước khi phân tích.
- Hiển thị kết quả trực quan với biển số được khoanh vùng.
- Responsive, hoạt động tốt trên mọi thiết bị.

## Công Nghệ Sử Dụng

### Backend
- **Python 3.10+**: Ngôn ngữ lập trình chính
- **Flask 3.0.0**: Web framework để xây dựng API và server
- **OpenCV 4.8.1**: Thư viện xử lý ảnh và computer vision
- **EasyOCR 1.7.2**: Engine nhận dạng ký tự quang học
- **NumPy 1.26.2**: Thư viện tính toán số học và xử lý ma trận
- **Pillow 10.2.0+**: Thư viện xử lý ảnh bổ sung

### Frontend
- **HTML5**: Cấu trúc trang web
- **CSS3**: Styling với flexbox và grid
- **JavaScript ES6+**: Xử lý tương tác người dùng
- **Font Awesome**: Thư viện icon
- **Google Fonts**: Font chữ (Inter)

## Cài Đặt

### Yêu Cầu Hệ Thống
- Hệ điều hành: Windows 10/11, Linux, hoặc macOS
- Python phiên bản 3.10 trở lên
- RAM tối thiểu: 4GB (khuyến nghị 8GB)
- Dung lượng ổ cứng trống: tối thiểu 1GB

### Các Bước Cài Đặt

**Bước 1: Tạo môi trường ảo (Virtual Environment)**

Trên Windows:
```
python -m venv .venv
.venv\Scripts\activate
```

Trên Linux/macOS:
```
python3 -m venv .venv
source .venv/bin/activate
```

**Bước 2: Cài đặt các thư viện phụ thuộc**

```
pip install -r requirements.txt
```

Lưu ý: Lần cài đặt đầu tiên có thể mất 5-10 phút vì EasyOCR cần tải các model ngôn ngữ (khoảng 100MB).

**Bước 3: Kiểm tra cài đặt**

```
python -c "import cv2, easyocr, flask; print('Cài đặt thành công!')"
```

## Sử Dụng

### Khởi động server

```
python app.py
```

Server sẽ khởi động tại địa chỉ: http://localhost:5000

### Sử dụng giao diện web

1. Mở trình duyệt và truy cập: http://localhost:5000
2. Kéo thả ảnh vào vùng upload hoặc click "Chọn Từ Máy Tính"
3. Nhấn nút "Bắt Đầu Nhận Diện"
4. Xem kết quả hiển thị với biển số được khoanh vùng

Định dạng ảnh hỗ trợ: JPG, PNG, BMP, GIF
Kích thước tối đa: 16MB

### Sử dụng API

**Endpoint: POST /api/upload**

Upload ảnh để nhận diện biển số:

```
curl -X POST http://localhost:5000/api/upload -F "file=@image.jpg"
```

Kết quả trả về (JSON):
```
{
  "status": "success",
  "message": "Đã nhận diện 1 biển số",
  "count": 1,
  "plates": [
    {
      "license_plate": "59A-12345",
      "confidence": 87.5,
      "bbox": [150, 200, 300, 80]
    }
  ],
  "result_image_base64": "..."
}
```

**Endpoint: GET /health**

Kiểm tra trạng thái server:

```
curl http://localhost:5000/health
```

## Cấu Trúc Thư Mục

```
TestCK/
├── app.py                              # File chính khởi động ứng dụng
├── config.py                           # File cấu hình
├── requirements.txt                    # Danh sách thư viện cần cài
├── README.md                           # File tài liệu này
│
├── models/                             # Module xử lý nhận diện
│   ├── __init__.py
│   └── license_plate_detector.py      # Logic phát hiện và OCR biển số
│
├── templates/                          # Giao diện HTML
│   └── index.html                      # Trang web chính
│
├── static/                             # Tài nguyên tĩnh
│   ├── css/
│   │   └── style.css                   # File CSS
│   ├── js/
│   │   └── main.js                     # JavaScript xử lý frontend
│   ├── images/                         # Hình ảnh giao diện
│   └── uploads/                        # Thư mục lưu ảnh upload và kết quả
│
└── __pycache__/                        # Cache Python (tự động tạo)
```

## Thuật Toán Hoạt Động

### Giai đoạn 1: Tiền xử lý ảnh
1. Resize ảnh nếu quá lớn (tối đa 1920px width)
2. Chuyển sang ảnh xám
3. Cân bằng histogram để tăng tương phản
4. Lọc nhiễu bằng bilateral filter

### Giai đoạn 2: Phát hiện vùng biển số
1. Phát hiện cạnh bằng thuật toán Canny
2. Áp dụng morphological closing để kết nối các cạnh
3. Tìm contours và lọc theo tiêu chí:
   - Tỷ lệ khung hình: 1.5 - 5.5
   - Diện tích tối thiểu: 2000 pixels
   - Có 4 góc (hình chữ nhật)
4. Loại bỏ các vùng trùng lặp bằng Non-maximum suppression

### Giai đoạn 3: Tiền xử lý vùng biển số cho OCR
1. Resize để tăng độ phân giải (chiều cao tối thiểu 100px)
2. Làm sạch nhiễu
3. Adaptive thresholding
4. Tạo thêm phiên bản đảo màu (inverted)

### Giai đoạn 4: Nhận dạng ký tự bằng EasyOCR
1. Chạy OCR trên nhiều phiên bản ảnh (gốc, threshold, inverted)
2. Chọn kết quả có độ tin cậy cao nhất
3. Làm sạch text: chỉ giữ chữ, số, dấu gạch và chấm

### Giai đoạn 5: Áp dụng luật biển số Việt Nam
1. Khớp với các pattern biển số VN (xe máy, ô tô cũ, ô tô mới)
2. Sửa lỗi nhận dạng phổ biến:
   - Vị trí chữ cái: 0→O, 1→I, 5→S, 8→B
   - Vị trí số: O→0, I→1, S→5, B→8
3. Thêm dấu phân cách nếu thiếu (-, .)
4. Format lại theo đúng chuẩn

## Hiệu Năng

### Độ Chính Xác
- Tỷ lệ phát hiện biển số: ~90% (điều kiện ánh sáng tốt, góc chụp thẳng)
- Độ chính xác OCR: ~85% (biển số rõ nét, độ phân giải cao)
- Thời gian xử lý: 2-5 giây/ảnh (CPU), 1-2 giây/ảnh (GPU)

### Tối Ưu Hóa
Để tăng tốc độ:
- Sử dụng GPU nếu có (sửa gpu=True trong EasyOCR Reader)
- Giảm độ phân giải ảnh đầu vào
- Giới hạn số lượng biển số tối đa cần tìm

Để tăng độ chính xác:
- Sử dụng ảnh độ phân giải cao (tối thiểu 800px width)
- Chụp ở góc thẳng, ánh sáng tốt
- Đảm bảo biển số trong tiêu cự

## Cấu Hình

### Thay đổi cổng server

Sửa trong file app.py (cuối file):
```python
app.run(host='0.0.0.0', port=8080, debug=True)
```

### Điều chỉnh tham số phát hiện

Trong file models/license_plate_detector.py, có thể sửa:
```python
# Khoảng tỷ lệ khung hình biển số
if (1.5 <= aspect_ratio <= 5.5 and ...):

# Diện tích tối thiểu
if area > 2000 and ...:

# Ngưỡng confidence OCR
if conf > 0.5:
```

### Thêm pattern biển số mới

Trong method apply_vietnam_license_plate_rules():
```python
pattern3 = r'^(\d{2})([A-Z])[-.]?(\d{5})$'  # Pattern mới
```

## Xử Lý Sự Cố

### Vấn đề 1: EasyOCR khởi tạo chậm
Hiện tượng: Lần chạy đầu tiên mất 2-3 phút
Nguyên nhân: EasyOCR đang tải model ngôn ngữ
Giải pháp: Đợi cho đến khi hoàn tất, chỉ xảy ra một lần

### Vấn đề 2: Lỗi module not found
Hiện tượng: ModuleNotFoundError: No module named 'cv2'
Giải pháp: Chạy lại pip install -r requirements.txt

### Vấn đề 3: Cổng 5000 đã được sử dụng
Hiện tượng: Port 5000 is already in use
Giải pháp Windows:
```
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```
Hoặc đổi sang cổng khác trong app.py

### Vấn đề 4: Độ chính xác thấp
Nguyên nhân có thể:
- Ảnh độ phân giải thấp
- Ánh sáng kém
- Góc chụp nghiêng quá nhiều
- Biển số bị mờ hoặc bẩn

Giải pháp:
- Chụp lại ảnh với chất lượng tốt hơn
- Đảm bảo ánh sáng đủ
- Chụp ở góc thẳng
- Vệ sinh biển số trước khi chụp

### Vấn đề 5: Lỗi memory với ảnh lớn
Hiện tượng: MemoryError khi xử lý ảnh resolution cao
Giải pháp: Ảnh tự động resize về 1920px width. Nếu vẫn lỗi, giảm giá trị max_width trong hàm preprocess_image()

## Deployment Production

Để triển khai lên môi trường production, nên sử dụng WSGI server thay vì Flask development server:

### Sử dụng Gunicorn (Linux/macOS)
```
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Sử dụng Waitress (Windows)
```
pip install waitress
waitress-serve --port=5000 app:app
```

### Cấu hình Nginx (Optional)
Có thể đặt Nginx phía trước để làm reverse proxy, xử lý static files và load balancing.

## Bảo Mật

Lưu ý khi triển khai production:
1. Thay đổi SECRET_KEY trong app.py
2. Tắt DEBUG mode
3. Giới hạn file size upload
4. Thêm authentication nếu cần
5. Sử dụng HTTPS
6. Định kỳ xóa file upload cũ

## Phát Triển Thêm

### Tính năng có thể mở rộng:
- Lưu lịch sử nhận diện vào database
- Thêm authentication và user management
- Hỗ trợ nhận diện từ video/camera trực tiếp
- API cho mobile app
- Export kết quả ra Excel/CSV
- Dashboard thống kê

### Cải thiện thuật toán:
- Fine-tune EasyOCR cho biển số VN
- Thêm preprocessing cho biển số cũ/phai màu
- Xử lý biển số bị che khuất một phần
- Nhận dạng biển số từ nhiều góc độ

## Giấy Phép

Dự án này được phát hành dưới giấy phép MIT License. Bạn có thể tự do sử dụng, sửa đổi và phân phối.

## Liên Hệ

**Thien Nhat Group - AI Plate Recognition**

Email: nhatnt1302@ut.edu.vn
Điện thoại: +84 123-456-789

## Lịch Sử Phiên Bản

### Version 2.0.0 (28/01/2026)
- Viết lại hoàn toàn sử dụng OpenCV + EasyOCR
- Loại bỏ dependency YOLOv8 và PyTorch
- Cải thiện tốc độ xử lý (nhanh hơn 2-3 lần)
- Đơn giản hóa giao diện web
- Tăng cường luật sửa lỗi cho biển số VN
- Sửa nhiều bugs và tối ưu hóa

### Version 1.0.0
- Phiên bản đầu tiên sử dụng YOLOv8 + EasyOCR
- Giao diện web cơ bản
- API REST endpoints
- Hỗ trợ biển xe máy và ô tô VN

## Ghi Nhận

Dự án này sử dụng các thư viện mã nguồn mở:
- EasyOCR - Thư viện OCR xuất sắc
- OpenCV - Công cụ computer vision mạnh mẽ
- Flask - Web framework đơn giản và linh hoạt
- NumPy - Thư viện tính toán khoa học

Cảm ơn cộng đồng Python và các nhà phát triển đã đóng góp các công cụ tuyệt vời này.
