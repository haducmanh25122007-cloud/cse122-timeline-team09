# Báo cáo kiểm thử · TimeLine

## Điều kiện chạy

Kiểm thử trên Google Chrome 160.0.8195.44 qua Playwright, Windows, máy chủ `http://127.0.0.1:8080/`. Dữ liệu thử là bản đã đưa vào kho. Mỗi nhóm nghiệp vụ mở hồ sơ trình duyệt riêng. Múi giờ của ma trận là Asia/Ho_Chi_Minh. Kích thước ghi theo pixel CSS. Đây là viewport mô phỏng trong trình duyệt máy tính, chưa phải phép thử phần cứng iOS hay Android.

| Kích thước | Sáng | Tối | Tổng |
| --- | ---: | ---: | ---: |
| 1440 × 960 | 23/23 | 23/23 | 46/46 |
| 768 × 1024 | 23/23 | 23/23 | 46/46 |
| 390 × 844 | 23/23 | 23/23 | 46/46 |
| **Toàn bộ** | **69/69** | **69/69** | **138/138** |

Trên các đường dẫn hợp lệ của ma trận, số lỗi JavaScript, lỗi console, yêu cầu thất bại, phản hồi HTTP từ 400, ảnh thiếu kích thước tự nhiên và trang tràn chiều ngang đều bằng **0**. Kiểm tra 44 tệp hình, 828 lượt ảnh trong DOM và 46 đích nội bộ sau khi nhóm theo đường dẫn và neo. Có 20 biến tự định nghĩa trong bộ token và tất cả đều có nơi sử dụng. [Danh mục màn hình](screen-list.md) liệt kê từng trang và ảnh tương ứng.

Bài kiểm tra trạng thái thiếu API chủ động đóng máy chủ thử nghiệm. Kiểm tra lỗi 404 trên Pages chủ động yêu cầu một đường dẫn sai. Hai tình huống này tách khỏi phép đếm lỗi khi tải trang hợp lệ.

## Nghiệp vụ đã chạy

| Nhóm | Điều kiện đạt |
| --- | --- |
| Phiên và hồ sơ | Bốn nút đăng nhập nhanh, 403, kiểm tra email trùng, đăng ký, đổi tên, OTP, đăng nhập mật khẩu mới, đọc thông báo và khôi phục mẫu |
| Trục và gallery | Lọc, phóng tranh, chuyển ảnh, đánh dấu mốc làm tiến độ tăng từ 15/35 lên 16/35, lưu ghi chú AI-1 |
| Sơ đồ | Chọn nút và nhãn, tô sáng hai hướng, dừng sau bước thứ hai, đổi chuyên đề và lưu ghi chú AI-2 |
| Thi và tự luận | Gắn cờ rồi tải lại, trả lời 28/28 câu đạt 10,00, hết giờ với một câu đúng đạt 0,25, luyện nhanh, mở kho sai, lưu nháp, nộp lại |
| Giáo viên | Tạo, sửa, lưu trữ, khôi phục sự kiện, sắp xếp trục, chặn tự trỏ và vòng lặp, thêm/sửa/gỡ cạnh, duyệt câu AI-3, giao và chấm |
| Quản trị và AI | Thay lớp, vai trò, vô hiệu hóa và kích hoạt, kiểm tra khoảng năm, lỗi và thử lại, từ chối và biên soạn thủ công |
| Liên vai trò | Giáo viên tạo bài, học sinh nộp, giáo viên cho 9,5 điểm, học sinh đọc phản hồi đúng bài |
| Điện thoại 1 | Bộ chuyển trang 404, phóng và đổi hướng trục, căn giữa mốc, tìm không dấu và điều hướng tranh bằng bàn phím |
| Điện thoại 2 | Vừa khung cả tám chuyên đề và toàn đồ thị. Từ sơ đồ sang hồ sơ, luyện tập rồi quay lại đúng mốc |
| Điện thoại 3 | Liên kết thông báo cho học sinh, giáo viên. Tự nộp sau khi lưu và thoát về phòng luyện thi |
| Điện thoại 4 | Sửa nội dung sau duyệt khóa nút lưu cho cả ba AI. Khôi phục mẫu giữ dữ liệu ngoài tiền tố dự án |
| JSON Server | Tạo tài nguyên trong bộ nhớ, sửa, lưu trữ, khôi phục, đọc lại. Dừng máy chủ, xác nhận chuyển từ 10 giai đoạn về 9 giai đoạn cục bộ |

Kiểm tra thời gian bằng cách điều chỉnh mốc khởi đầu trong hồ sơ thử nghiệm, không chờ đủ 50 phút. Cách chấm kiểm thử riêng năm mức điểm đúng/sai, câu trống và đồng hồ. Khóa đề được đối chiếu trong [hồ sơ nguồn](exam-sources.md).

## Lỗi phát hiện trong quá trình kiểm tra

- Lớp nhãn trùng tên với Bootstrap làm chữ bị cắt. Đổi tên thành `check-label` và kiểm tra kích thước thật của nhãn sau khi tải phông.
- Khi chọn giảm chuyển động, lệnh cuộn bằng JavaScript vẫn chạy hiệu ứng. Điều chỉnh hành vi theo cả tùy chọn cá nhân và hệ thống, kiểm tra mốc được căn giữa khi xoay dọc.
- Sơ đồ tất cả sự kiện chưa vừa khung điện thoại do giới hạn thu nhỏ ban đầu. Cho phép theo tỉ lệ của chính vùng nhìn và kiểm tra cả hai chiều.
- Dữ liệu giữa các dự án cùng tên miền có thể dùng chung khóa trình duyệt. Đặt tiền tố `sk09.` và kiểm thử khôi phục có giới hạn.

## Tái lập

Trong terminal đầu, từ thư mục gốc chạy `python -m http.server 8080 --bind 127.0.0.1`. Terminal thứ hai dùng Node.js 20+ và Chrome.

```sh
npm ci
npm test
```

| Lệnh | Phạm vi |
| --- | --- |
| `npm run check` | Cú pháp ES Modules, xác thực dữ liệu, khóa, điểm, tài nguyên, liên kết tài liệu và token |
| `npm run qa` | Tải mọi trang đúng vai trò, đợi `main[data-ready]`, giải mã ảnh, kiểm tra DOM, tiêu đề, chân trang, nhãn và neo |
| `npm run test:flows` | Bảy nhóm nghiệp vụ ở chiều rộng 1440 px |
| `npm run test:journeys` | Bốn nhóm bổ sung ở chiều rộng 390 px |
| `npm run test:api` | JSON Server chỉ dùng dữ liệu trong bộ nhớ và cổng loopback tạm |

Để cập nhật bộ 65 ảnh, chạy lần lượt các lệnh sau trên bản mẫu sạch. Ma trận chi tiết được tạo ở `test-results/matrix.json`. Thư mục này được loại khỏi Git.

```sh
node tests/browser.mjs --screenshots
node tests/flows.mjs --screenshots
node tests/journeys.mjs --screenshots
```

Để kiểm tra thư mục con trên Pages bằng PowerShell, giữ dấu gạch chéo cuối địa chỉ. Chỉ chạy các lệnh duyệt web sau. Bài thử JSON Server dùng máy chủ cục bộ.

```powershell
$env:QA_BASE = 'https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/'
npm run qa
npm run test:flows
npm run test:journeys
Remove-Item Env:QA_BASE
```

Ảnh tiêu biểu gồm [trang chủ tối](../design/mockups/index-390-dark.jpg), [đồ thị](../design/mockups/international-flow.jpg), [kết quả](../design/mockups/result-flow.jpg), [hết giờ](../design/mockups/timeout-390-flow.jpg) và [chi tiết mốc](../design/mockups/dien-bien-phu-390-flow.jpg).
