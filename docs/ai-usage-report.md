# Báo cáo sử dụng AI

## Trong quá trình xây dựng

Trợ lý lập trình hỗ trợ phân rã yêu cầu, viết HTML, CSS, JavaScript, tạo tranh SVG, chuẩn hóa dữ liệu mẫu, lược soạn lời giải, soạn tài liệu và viết kiểm thử. Các bước tự động gồm kiểm tra khóa dữ liệu, chụp ảnh bằng trình duyệt, thử luồng giữa các vai trò và thao tác GitHub. Các commit dùng tài khoản được cấu hình tại máy. Bảng [phân công](team-assignment.md) nêu phần mỗi thành viên phụ trách khi tiếp nhận và bảo vệ.

Bộ câu hỏi được chọn từ các đề có thể truy nguyên, giữ số câu và thứ tự phương án. Nội dung lược soạn được gắn nhãn trong ứng dụng. Đáp án được đối chiếu với [bảng nguồn](exam-sources.md) và bằng kiểm thử. Dự án dựng 35 tranh SVG để minh họa. Bộ 19 ảnh chụp lấy từ Wikimedia Commons có [nguồn, tác giả và giấy phép riêng](photo-credits.md). Trợ lý hỗ trợ xử lý WebP, tách bầu trời khỏi ảnh Ngọ Môn, phối cảnh mở đầu, viết tương tác và kiểm thử bằng Chrome. Cảnh đầu là ảnh ghép. Ngày của ảnh được ghi riêng với ngày sự kiện. Trước khi dùng trong dạy học chính thức, giáo viên cần đối chiếu câu chữ, nhận định và ngữ cảnh với bản đề gốc.

## Trong sản phẩm

Ba trợ lý trong [ai-assistant.js](../js/modules/ai-assistant.js) chạy bằng quy tắc ngay trong trình duyệt. Màn hình ghi rõ **AI mô phỏng**. Không gọi mô hình từ xa, không dùng khóa dịch vụ và không gửi văn bản đi phân tích. Khi chọn nguồn REST, thao tác lưu học liệu đã duyệt có thể ghi vào API đã cấu hình.

| Chức năng | Đầu vào và cách xử lý | Đầu ra sau khi duyệt |
| --- | --- | --- |
| AI-1 · [Sắp xếp và tóm tắt](../design/mockups/ai-summary-390-flow.jpg) | Học sinh ở trục hoặc giáo viên ở quản lý sự kiện chọn một hoặc hai mốc. So sánh năm và ngày, lấy câu đầu của bối cảnh và ghép với ý nghĩa đã lưu. | Ghi chú theo tài khoản. Không tự sửa hồ sơ lịch sử. |
| AI-2 · [Truy vết nhân quả](../design/mockups/ai-chain-390-flow.jpg) | Chọn một mốc trên sơ đồ. Duyệt liên kết vào và ra, tập hợp các mốc có thể tới được và lý giải trên các cạnh kề. | Ghi chú. Tại trình dựng, nếu tìm thấy quan hệ gián tiếp, điền bản nháp để giáo viên kiểm tra và bấm thêm liên kết riêng. |
| AI-3 · [Soạn câu hỏi](../design/mockups/ai-question-390-flow.jpg) | Giáo viên chọn mốc, bối cảnh và dạng đề. Trắc nghiệm dùng ba tên mốc gần năm làm phương án nhiễu. Tự luận dùng yêu cầu phân tích và gợi ý chấm. | Câu mang mã `GV` vào `quizQuestions`. Câu tự luận có thể dùng để giao bài. Câu trắc nghiệm có bộ lọc riêng. |

### Bài kiểm tra ba luồng

1. Mở trợ lý, chọn sự kiện và nhập ít nhất 10 ký tự. Thử tình huống **Thiếu dữ liệu**, bấm **Chỉnh sửa**. Phần nhập trước đó được giữ lại.
2. Chọn **Lỗi xử lý** rồi **Phân tích**. Thử **Thử lại**, hoặc **Dùng thủ công** nếu muốn viết lại nội dung. Có thể **Bỏ qua** để đóng.
3. Ở tình huống bình thường, quan sát trạng thái xử lý, đọc bản gợi ý và phần **Căn cứ**. Bấm **Từ chối** để quay lại mà chưa lưu.
4. Phân tích lại rồi bấm **Chấp nhận**. Nếu sửa sau khi đã duyệt, nút lưu bị khóa tới lần duyệt tiếp theo. Bấm **Lưu** và kiểm tra ghi chú hoặc ngân hàng câu hỏi.

## Giới hạn cần giải thích

Chọn mốc gần năm có thể tạo phương án nhiễu quá dễ. Hai mốc nối được qua nhiều cạnh không mặc nhiên có quan hệ nhân quả trực tiếp. Tóm tắt theo câu đầu có thể bỏ sót chi tiết quan trọng. Vì vậy người duyệt cần đọc căn cứ, kiểm tra niên đại và chỉnh câu chữ trước khi lưu. Ba trợ lý không chấm bài tự luận thay giáo viên.

Các kịch bản tự động nằm ở [kiểm thử nghiệp vụ](../tests/flows.mjs) và [kiểm thử điện thoại](../tests/journeys.mjs).
