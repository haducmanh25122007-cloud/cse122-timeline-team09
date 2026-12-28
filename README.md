# TimeLine · Sử Ký Số

**BTL-09 · Hệ thống hỗ trợ giảng dạy và học tập môn Lịch sử**
Phát triển ứng dụng Web cơ bản · CSE122-67ANM01 · Sử Ký Ngày Nay · VJZUD4

[Trải nghiệm trên GitHub Pages](https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/) · [Đăng nhập nhanh](https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/pages/login.html) · [23 màn hình](docs/screen-list.md) · [Kịch bản bảo vệ](docs/obs-video-script-guide.md)

![Cảnh ghép Ngọ Môn lúc hoàng hôn, tiêu đề Dòng chảy lịch sử Việt Nam và nút xem hành trình](design/mockups/index-1440-light.jpg)

## Khám phá không cần đăng nhập

- Chọn **Xem hành trình** để đi qua bảy mốc từ 1930 đến 2007. Có thể tạm dừng, chọn năm, vuốt hoặc dùng phím trái và phải. Phím Escape đóng trình xem.
- Ở [Dấu mốc lịch sử](https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/#milestones), chọn **1954** rồi kéo thanh giữa tranh và ảnh. Chọn **Xem ảnh gốc** để đọc chú thích và nguồn, hoặc **Đọc câu chuyện** để mở hồ sơ sự kiện.
- Tìm “dien bien” trong [thư viện 19 ảnh](https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/pages/visitor-preview.html?view=photos). Mở ảnh, phóng to rồi kéo để xem chi tiết. [Thư viện 35 tranh](https://haducmanh25122007-cloud.github.io/cse122-timeline-team09/pages/visitor-preview.html?view=gallery) có bộ lọc riêng theo giai đoạn.
- Thử câu hỏi ở cuối trang chủ hoặc mở **Cài đặt** để đổi cỡ chữ, chủ đề và chọn **Giảm chuyển động**. Khi thiết bị yêu cầu giảm chuyển động, cảnh mở đầu và hành trình chờ người xem chủ động phát.

| Hành trình lịch sử | Tranh và ảnh tư liệu |
| --- | --- |
| ![Hành trình qua mốc 1954](design/mockups/tour-1440-flow.jpg) | ![Đối chiếu tranh với ảnh tại Điện Biên Phủ](design/mockups/comparison-1440-flow.jpg) |

Cảnh mở đầu ghép ảnh Ngọ Môn của Fox Daniel Huynh với Thung Nham của Yenthuong225 theo CC BY-SA 4.0. [Nguồn và giấy phép của từng ảnh](docs/photo-credits.md).

## Thử một hành trình học

1. Vào **Đăng nhập → Học sinh**. Mở **Trục thời gian**, tìm “Điện Biên Phủ” và chọn mốc 07/05/1954. Đọc diễn biến, đánh dấu đã học rồi mở **Xem nhân quả**.
2. Bấm **Chạy truy vết từng bước**. Chọn nhãn nối đến Hiệp định Genève để đọc căn cứ. Quay lại mốc và bấm **Ôn câu liên quan** để làm bài có lời giải.
3. Vào **Ôn thi THPT** để làm đề 0801 trong 50 phút, hoặc luyện theo năm và chủ đề. Nộp bài để xem điểm, nhóm kiến thức cần ôn và lịch sử.
4. Tại **Bài tập**, nộp bài “Thời cơ tháng Tám”. Đổi sang giáo viên ở cùng trình duyệt, chấm bài, rồi trở lại tài khoản học sinh và mở thông báo nhận xét.

## Tài khoản minh họa

Trang đăng nhập có bốn nút theo vai trò. Mật khẩu mẫu chung là `SuKy2026!`. Đây là dữ liệu dành cho bài tập giao diện. Chỉ dùng thông tin giả khi thử đăng ký.

| Vai trò | Email | Có thể thử |
| --- | --- | --- |
| Khách | Không cần tài khoản | Xem hành trình, so sánh ảnh, mở trục, thử một câu hỏi |
| Học sinh | `hs1@suky.example` | Học, làm đề, nộp bài lớp 12A1 |
| Giáo viên | `gv1@suky.example` | Dựng học liệu, giao và chấm bài lớp 12A1 |
| Quản trị viên | `admin@suky.example` | Phân vai trò, quản lý giai đoạn, cấu hình dữ liệu |

Cặp `gv2@suky.example` và `hs4@suky.example` thuộc lớp 12A2. Phiên đăng nhập theo tab. Dữ liệu cục bộ dùng chung cho các tab cùng trình duyệt và cùng địa chỉ gốc. Tải lại trang đang mở để nhận thay đổi từ tab khác.

## Chạy bằng máy chủ tĩnh

Tại thư mục chứa `index.html`, chạy lệnh sau rồi mở [trang chủ cục bộ](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

HTML5, Bootstrap 6.0.0-alpha.2 qua CDN, CSS tự viết và JavaScript ES Modules chạy trực tiếp. Dùng HTTP trên loopback hoặc HTTPS để trình duyệt nạp mô-đun, JSON và Web Crypto. Nhấp đúp tệp qua `file://` sẽ không khởi tạo đúng ứng dụng. Ảnh, tranh, biểu tượng, phông chữ và dữ liệu mẫu nằm ngay trong kho. Bootstrap được nạp riêng từ jsDelivr.

### Chọn nguồn dữ liệu

- **Bản mẫu cục bộ** là mặc định trên Pages. Lần đầu, `js/api.js` đọc `assets/data/db.json`, sau đó dùng `localStorage` với tiền tố `sk09.`. Thêm, sửa, lưu trữ và khôi phục chỉ thay đổi bản trong trình duyệt.
- **JSON Server** dùng khi cần chung dữ liệu giữa các trình duyệt. Giữ máy chủ tĩnh chạy, mở terminal thứ hai và chạy hai lệnh dưới đây. Trong **Cài đặt → Nguồn dữ liệu**, chọn **JSON Server / MockAPI**, nhập `http://127.0.0.1:3001` rồi lưu. Kiểm tra nhãn **API** ở chân trang.

```sh
npm ci
npm run api
```

Lệnh `npm run api` chạy JSON Server 0.17.4 và ghi vào `db.json` gốc. Nếu muốn giữ nguyên dữ liệu mẫu khi thử, sao chép `db.json` thành `test-results/demo.json` rồi chạy `npx json-server --watch test-results/demo.json --port 3001 --host 127.0.0.1`. Tạo thư mục `test-results` trước nếu cần. Với MockAPI, cần đủ chín tài nguyên cùng tên, hỗ trợ GET danh sách, POST và PUT theo ID, cho phép CORS. Dùng API HTTPS khi chạy từ Pages.

Nếu một tài nguyên không đọc được lúc khởi tạo, ứng dụng chuyển sang bản cục bộ và báo ở giao diện. Hai nguồn độc lập, không tự đồng bộ hai chiều. Lỗi trong lúc ghi được báo để người dùng thử lại. **Khôi phục dữ liệu mẫu** yêu cầu xác nhận, xóa nháp, bài thi đang làm, ghi chú, nhật ký và dữ liệu cục bộ của dự án, rồi đưa về đăng nhập. Thao tác này giữ tùy chọn giao diện và không ghi vào máy chủ từ xa.

### Kiểm tra trên trình duyệt

Dùng Node.js 20+ và Google Chrome. Các thư viện npm chỉ phục vụ phát triển và kiểm thử. Mở máy chủ ở cổng QA trong terminal thứ nhất.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Trong terminal thứ hai, chạy các lệnh sau.

```sh
npm ci
npm test
```

`npm run test:museum` kiểm tra chuyển cảnh, so sánh tranh và ảnh, điều khiển bàn phím, thao tác cảm ứng và giảm chuyển động. `npm run check` chạy riêng các kiểm tra tĩnh và điểm thi. Có thể dùng Chromium của Playwright bằng cách chạy `npx playwright install chromium` và đặt biến môi trường `QA_BROWSER=bundled`. [Quy trình QA](docs/qa-report.md) giải thích cách chụp lại ảnh, đọc ma trận và chạy trên bản phát hành.

## Cấu trúc và phạm vi

| Vị trí | Trách nhiệm |
| --- | --- |
| `index.html`, `pages/`, `404.html` | Trang chủ, 22 trang con, bộ chuyển hướng khi Pages gặp đường dẫn sai |
| `css/`, `assets/` | Token sáng tối, bố cục đáp ứng, phông chữ, tranh và bản sao dữ liệu |
| `js/main.js`, `js/auth.js`, `js/ui.js` | Khởi tạo, kiểm tra vai trò, điều hướng, hộp thoại, biểu mẫu và trạng thái |
| `js/api.js`, `db.json` | Dữ liệu cục bộ hoặc REST, kiểm tra nguồn và phục hồi |
| `js/modules/` | Hành trình, triển lãm ảnh, trục, đồ thị, chấm thi, bài nộp, giáo viên, quản trị và ba trợ lý mô phỏng |
| `design/`, `docs/`, `tests/` | Thiết kế, ảnh thật của giao diện, hồ sơ học phần và kiểm thử tự động |

Ngân hàng có **60 câu lược soạn** từ đề thi 2021–2025 và đề tham khảo chương trình 2018. Mỗi câu giữ năm, mã, số thứ tự, thứ tự lựa chọn, lời giải và nguồn. [Bảng đối chiếu](docs/exam-sources.md) phân biệt bản gốc, nơi đăng lại và khóa chấm. OTP, phân quyền và ba luồng AI là mô phỏng phía trình duyệt. Không dùng bản demo làm dịch vụ lưu trữ hồ sơ thật hay tổ chức thi chính thức.

## Hồ sơ bàn giao

- [Đề xuất và mô hình dữ liệu](docs/project-proposal.md) · [Danh sách màn hình](docs/screen-list.md) · [Phân công nhóm](docs/team-assignment.md)
- [Báo cáo sử dụng AI](docs/ai-usage-report.md) · [Nguồn đề và đáp án](docs/exam-sources.md) · [Kiểm thử](docs/qa-report.md)
- [Hệ thống thiết kế](design/design-system.md) · [Tài nguyên Figma](design/figma-link.txt) · [Ảnh chụp](design/mockups/) · [Kịch bản OBS](docs/obs-video-script-guide.md)
- [Đề tài trên hệ thống học phần](https://vietcodedi.id.vn/projects/topics/9) có thể yêu cầu đăng nhập.

GitHub Pages phục vụ trực tiếp nhánh `main` tại `/`. Mọi đường dẫn nội bộ của ứng dụng đều tương đối theo thư mục dự án. Tệp `404.html` tại gốc chuyển yêu cầu sai về `pages/404.html`.
