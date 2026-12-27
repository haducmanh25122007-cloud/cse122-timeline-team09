# Phân công nhóm Sử Ký Ngày Nay

CSE122-67ANM01 · BTL-09 TimeLine · Mã nhóm **VJZUD4**

| Thành viên | Phụ trách | Điểm cần trình bày khi bảo vệ |
| --- | --- | --- |
| **SV1 · HA DUC MANH** · 2551271180 | Khách, học sinh, giao diện dùng chung và responsive. Màn hình 1–8, đăng nhập, khôi phục và hồ sơ | Từ mốc tới câu hỏi, gallery, SVG tương tác, cách tính điểm và bản nháp trên điện thoại |
| **SV2 · TRAN ANH TAI** · 2551271212 · **Nhóm trưởng** | Giáo viên, tầng dữ liệu, thông báo và rà soát PR. Màn hình 9–13 và 21 | Kiểm tra vòng lặp, cách ghép lớp và bài nộp, chuyển từ REST về bản cục bộ và duyệt học liệu |
| **SV3 · PHAN TAT QUAN** · 2551271203 | Quản trị, tích hợp bố cục và điều hướng, cài đặt, trang lỗi, phát hành và QA. Màn hình 14–16, 20, 22 và 23 | Quyền truy cập, vô hiệu hóa, phục hồi dữ liệu, ma trận kiểm thử và chạy Pages |

Phân công thể hiện trách nhiệm theo đề bài. Phần chia các trang chung là đề xuất phối hợp khi trình bày. Tác giả commit và người thực hiện thao tác trên GitHub được xác định theo lịch sử thực tế của kho. Quá trình tự động dùng tài khoản đã đăng nhập trên máy.

## Điểm phối hợp

- SV1 và SV2 dùng cùng `eventIds`, `relatedEventId` và `periodId`. Một mốc được lưu trữ sẽ rời danh sách học nhưng không làm mất bản ghi gốc.
- SV2 và SV3 thống nhất cách đổi trạng thái, danh sách tài nguyên và trường `className`. Thử lại từ tài khoản khác sau khi giao bài, chấm bài hoặc đổi vai trò.
- SV3 kiểm tra thanh điều hướng, dòng tiêu đề, nút thoát lỗi và các đường dẫn dưới thư mục con. Cả nhóm kiểm tra [kịch bản bảo vệ](obs-video-script-guide.md) trên cùng bộ dữ liệu mẫu.

## Trình tự tích hợp

| Nhánh | Phạm vi rà soát |
| --- | --- |
| `feature/01-foundation` | Bảng màu, phông, ảnh, API và thành phần dùng chung |
| `feature/02-data-thpt-exams` | Chín thực thể, khóa đáp án, tham chiếu và đồng bộ hai bản dữ liệu |
| `feature/03-visitor-auth-common` | Khách, tài khoản và điều hướng theo vai trò |
| `feature/04-student-timeline-gallery` | Tiến độ, trục, gallery và tóm tắt |
| `feature/05-student-causality-svg` | Mũi tên, duyệt hai chiều và truy vết |
| `feature/06-student-thpt-quiz-submission` | Chấm thi, hết giờ, lịch sử và tự luận |
| `feature/07-teacher-portal` | Dựng học liệu, giao và chấm bài |
| `feature/08-admin-portal-ai` | Quản trị, cấu hình và các nhánh lỗi AI |
| `feature/09-docs-qa-release` | Tài liệu, ảnh chụp, hồi quy và kiểm tra phát hành |

Mỗi nhánh tính năng được tích hợp vào `dev` qua pull request. Bản phát hành đi từ `dev` sang `main`. [Xem các PR đã gộp](https://github.com/haducmanh25122007-cloud/cse122-timeline-team09/pulls?q=is%3Apr+is%3Amerged).
