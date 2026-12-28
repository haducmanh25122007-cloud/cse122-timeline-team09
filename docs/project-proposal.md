# Đề xuất BTL-09 · TimeLine

**Học phần** Phát triển ứng dụng Web cơ bản · CSE122-67ANM01
**Nhóm** Sử Ký Ngày Nay · VJZUD4
**Tên đề tài** [TimeLine – Hệ thống hỗ trợ giảng dạy và học tập môn Lịch sử](https://vietcodedi.id.vn/projects/topics/9)

## Vấn đề học tập

Khi ôn tập, học sinh có thể nhớ ngày 07/05/1954 nhưng chưa giải thích được sự kiện này tác động thế nào đến đàm phán tại Genève. Giáo viên cần một cách trình bày để học sinh nhìn thấy thứ tự, đọc căn cứ và vận dụng kiến thức vào câu hỏi hoặc bài tự luận.

TimeLine tổ chức một sự kiện thành hồ sơ dùng lại ở nhiều hoạt động. Từ một mốc, học sinh đọc bối cảnh và diễn biến, mở sơ đồ để tìm quan hệ, rồi làm câu liên quan. Khi xem lời giải, học sinh có thể mở đúng hồ sơ để kiểm tra lại lập luận.

## Ai dùng và kết quả cần đạt

| Người dùng | Công việc | Minh chứng hoàn thành |
| --- | --- | --- |
| Khách | Xem trước một giai đoạn, thử câu hỏi, đăng ký | Mở được mốc, nhận phản hồi và vào tài khoản đúng vai trò |
| Học sinh | Đối chiếu tranh và ảnh, liên hệ sự kiện, luyện thi, nộp tự luận | Tiến độ đổi sau khi đánh dấu, kết quả còn sau tải lại, nhận đúng điểm và phản hồi |
| Giáo viên | Tổ chức học liệu, thiết kế trục và đồ thị, giao và chấm theo lớp | Trục mới có thứ tự đã chọn, liên kết hợp lệ có lý giải, học sinh đúng lớp nhận bài |
| Quản trị viên | Điều phối tài khoản, vai trò, giai đoạn và nguồn dữ liệu | Tài khoản vô hiệu hóa không vào được khu vực riêng, danh mục sửa đổi phản ánh trên màn hình học |

## Một bài học mẫu

1. Giáo viên dùng trục **Độc lập và kháng chiến**, chọn Chiến dịch Biên giới, Điện Biên Phủ và Hiệp định Genève. Xem trước thứ tự thời gian.
2. Giáo viên mở trình dựng quan hệ, đọc căn cứ trên từng cạnh. Nếu đảo ngược liên kết thành vòng, hệ thống chặn thao tác lưu.
3. Học sinh mở mốc Điện Biên Phủ, đối chiếu tranh với [ảnh tư liệu](photo-credits.md) rồi truy vết. Giáo viên hỏi “Thắng lợi quân sự tạo thuận lợi gì cho cuộc đàm phán?” và yêu cầu dẫn chứng cụ thể.
4. Học sinh làm câu liên quan, đọc giải thích và nộp bài tự luận. Giáo viên có thể trả bài để sửa hoặc cho điểm kèm nhận xét. Học sinh mở thông báo để xem đúng bài.

## Mô hình dữ liệu

Các bản ghi dùng ID dạng chuỗi và có `id`, `createdAt`, `updatedAt`, `status`. Thời điểm tạo và sửa là chuỗi ISO. Mốc lịch sử giữ ngày hoặc năm theo độ chính xác của tư liệu. Hạn bài dùng thời gian địa phương do giáo viên chọn.

| Tài nguyên | Số mẫu | Trường chính và liên kết |
| --- | ---: | --- |
| `users` | 8 | `role`, `className`, `avgScore`, `learned`, `readIds`, `salt`, `passwordHash`. Một quản trị, hai giáo viên, năm học sinh |
| `periods` | 9 | `title`, `start`, `end`, `topic`, `color`. Chủ đề ôn tập gắn với giai đoạn |
| `events` | 35 | `periodId`, `date`, `year`, `type`, `title`, `summary`, `detail`, `figures`, `meaning`, `image` |
| `timelines` | 8 | `eventIds` là danh sách mốc có thứ tự. Một mốc có thể xuất hiện trên nhiều trục |
| `causalityLinks` | 28 | `fromEventId` và `toEventId` trỏ đến sự kiện, kèm `label` và `explanation` |
| `quizQuestions` | 60 | `relatedEventId`, `type`, `question`, `options`, `answer`, `explanation` và thông tin xuất xứ |
| `quizResults` | 9 | `userId`, `mode`, `questionIds`, `answers`, `duration`, `score` |
| `assignments` | 8 | `teacherId`, `className`, `instructions`, `due`, `maxScore` và mốc liên quan khi có |
| `submissions` | 9 | `userId`, `assignmentId`, `text`, `score`, `feedback` và cờ nộp muộn |

### Quy tắc nghiệp vụ

- Sự kiện thuộc khoảng năm của giai đoạn. Khi chỉnh ngày, kiểm tra các liên kết hiện có. Không cho tự trỏ, trùng cặp, tạo vòng hay đặt nguyên nhân sau hệ quả. Mỗi liên kết có căn cứ riêng.
- Lưu trữ chuyển trạng thái để có thể khôi phục. Trục, thư viện và đồ thị lấy các sự kiện còn hoạt động thuộc giai đoạn còn hoạt động. Lịch sử làm bài tham chiếu ID câu hỏi.
- Đề 0801 gồm 24 câu chọn một và 4 nhóm đúng/sai, thời hạn 50 phút. Điểm từng câu được cộng và quy về thang 10. Kết quả luyện tập tách khỏi trung bình thi thử. [Nguồn và cách tính](exam-sources.md).
- Bài tự luận theo lớp. Khi nộp, trạng thái chuyển sang `submitted`. Giáo viên chọn `graded` hoặc `revision_requested`. Nộp lại dùng cùng bản ghi. Bài muộn được đánh dấu để giáo viên nhận biết.
- Tài khoản chỉ vào khu vực tương ứng. Khách được chuyển tới đăng nhập. Người dùng đã đăng nhập sai vai trò tới trang 403. Bản demo hiển thị OTP ngay trên màn hình.

## Kiến trúc và tiêu chí nghiệm thu

Ứng dụng tĩnh nhiều trang. HTML khai báo `data-page`, `main.js` nạp dữ liệu và kiểm tra quyền, sau đó gọi `render(main)` từ mô-đun tương ứng. `ui.js` cung cấp giao diện chung. `api.js` cô lập thao tác dữ liệu. Mọi thay đổi cục bộ chỉ thuộc trình duyệt hiện tại. Chế độ REST cần một máy chủ riêng. Cả hai dùng cùng cấu trúc chín tài nguyên.

Đánh giá bằng [23 màn hình](screen-list.md), [các luồng liên vai trò](qa-report.md), khả năng giải thích nguồn chứng cứ và khả năng phục hồi khi dữ liệu trống hay lỗi. Đồ thị và tranh có chú thích bằng chữ. Màu chỉ hỗ trợ nhận biết. Tính năng AI dùng quy tắc công khai và bước duyệt trước khi lưu.

Giới hạn của bài tập gồm đăng nhập và phân quyền phía máy khách, không có dịch vụ gửi email, đồng bộ tự động giữa máy hoặc giám sát thi. Dữ liệu và tranh dùng để minh họa. Khi dạy chính thức cần giáo viên rà soát nội dung và đối chiếu tài liệu gốc.
