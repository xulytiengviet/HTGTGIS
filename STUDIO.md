# HTGTGIS Studio

Dùng **HTGTGIS.cmd** trên Windows có Python 3 hoặc chạy `python -m http.server 8127 --bind 127.0.0.1 --directory studio`. Mở [Studio](http://127.0.0.1:8127/). Không cần tải mô hình để sinh ảnh. Dùng **Tạo dữ liệu → Thử đọc ảnh này** để đọc theo hình dạng ký tự, **Nhận diện → Chọn ảnh** để nhập ảnh từ máy.

## Nhận diện GIS

[Mở bản chạy trực tuyến](https://xulytiengviet.github.io/HTGTGIS/studio/). Trang mở đầu bằng ảnh tổng hợp để thử luồng quét. Ảnh mới thay thế mẫu ngay khi nhập. Bản đồ vector được đóng gói sẵn, không gửi ảnh hoặc biển số tới dịch vụ bản đồ. Khi EasyOCR trả nhiều biển, chọn từng dòng để chuyển vùng tô sáng. Có thể nhấp tỉnh trên bản đồ để xem mã, sau đó nhấn **Tra mã** để quay lại kết quả quét.

Bảng ánh xạ 80 đầu số địa phương tới 34 tỉnh, thành theo [Phụ lục 02 Thông tư 51/2025/TT-BCA](https://congbao.chinhphu.vn/tai-ve-van-ban-so-51-2025-tt-bca-45356-57302#page=4). Đầu số 80 thuộc Cục CSGT. Địa danh cũ theo [Phụ lục 02 Thông tư 79/2024/TT-BCA](https://www.csgt.vn/upload/services/669893851_TT79.2024.TT.BCA.pdf#page=57) chỉ dùng để tham khảo. Mã 71 thuộc Vĩnh Long trong bảng mới và Bến Tre trong bảng cũ. Không thể suy ra ngày cấp, địa chỉ chủ xe hay vị trí xe. Chỉ áp dụng cho biển trong nước có đầu số địa phương. Không dùng cho biển quân đội hoặc ngoại giao.

[Địa giới và bản quyền](studio/assets/MAP-NOTICE.md) · HDX COD-AB Việt Nam ngày 18/02/2026, CC BY 3.0 IGO, hình học SVG từ giathanh/vietnam-province-map. Dữ liệu khái quát phục vụ minh họa. Màu vùng tra cứu thủ công không thay đổi nội dung OCR.

## Ba luồng sử dụng

- **Tạo dữ liệu**. Thử từng mẫu, đổi màu, nguồn sáng, độ mờ, che khuất, góc máy qua 24 bối cảnh. Đa giác màu xanh đánh dấu hình học gốc. AABB hiển thị phần còn nhìn thấy của từng ký tự. Kiểm định so lại SHA-256 ảnh và mask khi dựng lại. Phóng to để xem toàn bộ ảnh. Lô 90 hoặc 180 ảnh dùng lịch riêng theo seed, không sao chép các nút hiệu ứng hiện tại.
- **Nhận diện**. Studio thử khoanh vùng và nhận diện ngay khi chọn, kéo thả hoặc dán ảnh. Nếu cần, chọn 4 góc theo chiều kim đồng hồ từ trên trái. Bộ so khớp mẫu dùng Barlow, thử 4 hoặc 5 số cuối. Nếu chưa đủ rõ để đọc toàn chuỗi, hệ thống thử tách riêng hai chữ số đầu. Có thể sửa kết quả hoặc tự nhập mã để tra cứu. Đây là phép thử khi đã biết vùng biển. Điểm tương đồng chưa hiệu chuẩn thành xác suất. Với ảnh nhiều xe, cài môi trường Python 3.11 theo README, chạy `python app.py`, mở [Studio Flask](http://127.0.0.1:5000/studio/) và chọn EasyOCR. Mô hình có thể cần mạng ở lần đầu. Đường dẫn mới /api/studio xử lý ảnh trong RAM và trả kết quả trước/sau luật sửa. Trang cũ ở / vẫn có lịch sử ảnh trong static/uploads. Mặc định chạy Flask trên loopback, tắt debug.
- **Đánh giá**. Chọn manifest, giao thức và dự đoán đúng từng ID test. Có thể tải khung dự đoán trống. Báo cáo không tự sửa chữ, không gộp hai giao thức.

## Biên dịch và tái lập

Dùng Node.js 22.18+ hoặc 24. Kiểm thử trên Node 24, GCC 14, Linux x64. Cần trình biên dịch g++ hỗ trợ C++17, trên Windows có thể dùng MinGW-w64. Cầu nối native dùng double little-endian. Mã JS đã được dựng sẵn trong studio.

```sh
npm install
npm run native
npm run build
npm test
node engine/offline.mjs
node engine/generate.mjs study.zip 42173 2 native
python -m zipfile -e study.zip study
node engine/validate.mjs study
python tests/audit.py study.zip
node engine/baseline.mjs study unseen-plate > predictions.json
node engine/score.mjs study/manifest.json predictions.json unseen-plate
```

Dùng CMD hoặc shell UTF-8 khi chuyển hướng JSON. Thay 2 bằng 1 để tạo 90 ảnh, thay native bằng js để dùng vòng lặp JS. `tests/audit.py` cần Pillow và NumPy. Lệnh offline tạo HTML đơn tệp kèm ba tấm ảnh, phông và thông báo bản quyền. CLI validate áp dụng cho ZIP từ CLI cùng môi trường và bộ mã hóa. Khác trình duyệt, thư viện font hoặc JPEG có thể tạo hash khác. Với ZIP trình duyệt dùng audit.py để kiểm tra độc lập. Không dùng hai lần sinh riêng làm hai split.

Lõi engine/raster.cpp thực hiện lấy mẫu nghịch, che khuất, chiếu sáng và nhòe theo hướng. engine/native.cpp nhận buffer từ Node và trả các kênh ảnh. build.mjs chuyển riêng hai vòng lặp số học theo tập con cú pháp C++ sang JS, bỏ chú thích kiểu của TypeScript khi đóng gói. Không có bộ biên dịch C++ tổng quát hay WASM ở trang tĩnh. Khi sửa kernel phải kiểm tra lại tính tương đương.

## Quy ước htgtgis-1

| Trường hoặc thư mục | Quy ước |
|---|---|
| images, masks | JPEG 512 × 384 và PNG RGB có R=G=B bằng ordinal 1..N, nền 0. Đọc một kênh, không chuẩn hóa ID thành float. |
| box_source | Bốn góc trên mặt biển chuẩn hóa [0,1] theo chiều kim đồng hồ từ trái trên. |
| H, lens, skew | Homography từ mặt chuẩn ra ảnh trước biến dạng. Méo xuyên tâm và lệch dòng dùng chung cho ảnh và mask. Bốn đỉnh không biểu diễn độ cong giữa hai góc. |
| box_polygon, box_aabb | Đỉnh ảnh sau biến đổi, hộp bao bốn đỉnh trước che, có thể ra ngoài khung. |
| box_visible | Hộp pixel phần còn thấy [x0,y0,x1,y1), null khi mất hết. Mask lấy mẫu gần nhất, ảnh nội suy song tuyến. |
| plate, chars | Hai bộ YOLO riêng theo hộp nhìn thấy, chuẩn hóa theo khung ảnh. Lớp biển 0, lớp ký tự theo manifest.classes. Không xuất hộp rỗng. |
| occlusion_ratio | 1 − số pixel còn thấy / số pixel trước che trong khung. Cắt biên được báo riêng bằng truncated. |
| transcript_full, transcript_visible | Chuỗi đầy đủ và chuỗi các ký tự còn ít nhất một pixel. Tỷ lệ hiển thị không suy ra khả năng đọc. Dấu câu chỉ để hiển thị. |
| condition_tags | Sáng, camera, JPEG, viền dập giả lập, bụi, lóa, méo, lệch dòng và phản quang tùy cấu hình. |
| grammar | research-v1 kiểm tra chuỗi ô tô, xe máy, nhóm cuối 4 hoặc 5 số. Màu là biến thử độc lập. Không xác nhận mã địa phương, chủng loại pháp lý hay biển đã cấp. |
| subset | valid hoặc valid-close. Cặp gần nhau chỉ khác chữ số cuối và được giữ chung bối cảnh. |

## Giao thức

**unseen-plate** nhóm bắc cầu theo parent, chuỗi, tài nguyên nền, cảnh và dấu vân tay DCT 64 bit của mặt biển sạch (khoảng cách Hamming ≤ 3). Chặn JPEG trùng hệt. Phân nhóm tham lam hướng tới 66/17/17 theo bố cục, màu, cỡ và điều kiện, không bảo đảm mọi ô đều có mẫu. Chỉ so sánh các dấu vân tay duy nhất, vẫn bậc hai ở trường hợp xấu. Xem distribution trước khi dùng.

**unseen-condition** dùng ban ngày cho train, chạng vạng cho validation và đêm cho test. Cùng biển và nền có chủ đích. Camera và suy giảm cũng thay đổi, nên đây là thử nghiệm điều kiện hỗn hợp. Không diễn giải như khả năng khái quát sang cảnh mới.

## Chấm điểm và nghiệm thu

Một biển tham chiếu mỗi khung. predictions.json là mảng như dưới đây. Dùng text cấp ngoài cho OCR trên crop chuẩn. Chuỗi rỗng tính là xóa. Bỏ detections ở tất cả mẫu nếu chưa chạy detector. Mảng detections rỗng biểu thị có chạy nhưng không phát hiện.

```json
[{"id":"vn00000","text":"51G12345","detections":[{"box":[40,85,256,136],"score":0.92,"text":"51G12345"}]}]
```

CER dựa trên tổng khoảng cách chỉnh sửa chia tổng số ký tự. Ma trận thưa confusion có vị trí từ 1, ∅ là chèn hoặc xóa. AP nội suy 101 điểm cho một lớp biển tại IoU 0,50 đến 0,95 bước 0,05. End-to-end yêu cầu ứng viên điểm cao nhất đạt IoU ≥ 0,50 và khớp toàn chuỗi. Các nhóm điều kiện có thể chồng nhau.

Với dữ liệu thật được cấp phép, lưu ngoài Git. Manifest cần domain=real, authorized=true, license, version, source. Mỗi dòng có id, synthetic=false, image (đường dẫn tương đối), sha256.image, group_id theo phiên thu, scene_id, splits["unseen-plate"], transcript_full, plate.box_visible và các trường phân tầng. Khai báo cả train/validation để kiểm tra chồng lấn. Không đưa tên người hoặc tọa độ camera vào báo cáo. Phải tự kiểm chứng quyền, nhóm thu và tính độc lập với dữ liệu huấn luyện. Hash không phát hiện mọi bản sao đổi codec.

Đặt ngưỡng trước khi dự đoán. Ví dụ minh họa gate.json, không phải chuẩn nghiệm thu chung.

```json
{"minGroups":100,"minExact":0.95,"maxCER":0.01,"minE2E":0.90,"minMAP":0.85}
```

`node engine/score.mjs real/manifest.json predictions.json unseen-plate gate.json` kiểm tra hash ảnh cục bộ và trả mã khác 0 khi lỗi hoặc không đạt. Thiếu detector không thể PASS. Chỉ báo cáo tổng hợp nếu được phép.

## Nguồn và giới hạn

Kế thừa bộ phát hiện OpenCV/EasyOCR của HTGTGIS. Chuyển tọa độ từ context.py và sampling.py và dùng lại 24 cảnh AI từ [thtcsec/vn-lpr 0e9d980](https://github.com/thtcsec/vn-lpr/tree/0e9d9805df512f11025e9a7ac5eac9d1cd6daba3). Ba atlas PNG được kiểm tra SHA-256 rồi mã hóa WebP. Bản quyền và mô tả gốc trong studio/assets. Giữ thông báo MIT của thtcsec và OFL 1.1 của Barlow khi phân phối kèm phông. Giấy phép nguồn đó không tự động áp dụng cho toàn bộ kho fork.

Ảnh nhỏ dùng cảnh thu nhỏ ghép vào nền làm mờ. Không có phối cảnh 3D mới. Barlow Condensed là phông thay thế. Camera dùng các mức JPEG 94/72/48, không ép cùng bảng lượng tử hoặc lấy mẫu màu giữa các trình mã hóa. Lệch dòng, quang sai, dập nổi và phản quang là xấp xỉ. Chưa có benchmark trên ảnh thật.

