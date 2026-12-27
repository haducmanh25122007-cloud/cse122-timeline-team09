# Sử Ký Số · Hệ thống thiết kế

[Trang chủ sáng](mockups/index-1440-light.jpg) · [Trang chủ tối](mockups/index-1440-dark.jpg) · [Máy tính bảng](mockups/index-768-light.jpg) · [Điện thoại](mockups/index-390-light.jpg) · [Bảng mẫu SVG](figma-kit.svg)

Năm và tên sự kiện đứng trước phần diễn giải. Nền giấy ấm, dấu son và đường viền đồng phân cấp nội dung. Tranh phong cảnh, chim lạc và vòng trống đồng tạo điểm nhận diện trên trang chủ. Trang học và quản trị ưu tiên khoảng trống cho nội dung, biểu mẫu và biểu đồ.

## Bảng màu

[Token gốc](../css/tokens.css) chứa 20 biến dùng chung. Chủ đề mặc định theo hệ điều hành. Người dùng có thể đổi sáng và tối ở đầu trang, lựa chọn được lưu trong trình duyệt.

| Vai trò | Biến | Sáng | Tối |
| --- | --- | --- | --- |
| Nền chính | `--paper` | `#FAF7F0` | `#141210` |
| Nền phụ | `--tint` | `#F2EBDD` | `#2B251F` |
| Thẻ | `--card` | `#FFFFFF` | `#1F1B17` |
| Chữ | `--ink` | `#1F1B16` | `#F4EFE6` |
| Chữ phụ | `--muted` | `#5E5549` | `#BDB3A4` |
| Viền | `--line` | `#E2D6C3` | `#352E27` |
| Nút son và hover | `--red`, `--hover` | `#9B2226`, `#7D1B1E` | Giữ nguyên |
| Chữ nhấn | `--accent` | `#9B2226` | `#FF9B8C` |
| Đồng, ánh kim, mực xanh | `--gold`, `--shine`, `--blue` | `#C69214`, `#E2B23B`, `#1D3557` | Giữ nguyên |
| Thành công | `--ok` | `#2A6F4E` | `#80D5AB` |
| Cảnh báo | `--warn` | `#B86B11` | `#F0B862` |
| Lỗi | `--error` | `#B42318` | `#FF9286` |

## Chữ và bố cục

- **Merriweather** (`--serif`) dùng cho tiêu đề và năm. Tiêu đề trang dùng `clamp(1.75rem, 3.2vw, 2.85rem)`, tiêu đề trang chủ có thể lên tới 4,55 rem. Phông dự phòng Georgia và serif.
- **Be Vietnam Pro** (`--sans`) dùng cho đoạn văn, nút, nhãn và bảng. Thân bài 1 rem, chiều cao dòng 1,65. Có bốn cỡ tùy chọn từ 90% đến 120%. Phông dự phòng system-ui và sans-serif.
- Phông WOFF2 lưu cục bộ, phân bộ ký tự bằng [fonts.css](../css/fonts.css). Giấy phép [Merriweather](../assets/fonts/merriweather-OFL.txt) và [Be Vietnam Pro](../assets/fonts/bevietnampro-OFL.txt).
- Khung chính rộng tối đa 1.310 px. `--gutter` biến thiên từ 18 đến 100 px. Thẻ có viền 1 px, `--radius` 16 px, đệm 18–30 px, `--shadow` điều chỉnh theo nền thẻ.
- Flexbox và Grid đổi bố cục chính ở 1.100, 960, 800 và 680 px. Quy tắc hẹp hơn dành cho điện thoại nhỏ. [Bố cục](../css/style.css) và [quy tắc đáp ứng](../css/responsive.css) được nạp sau token. Bootstrap 6.0.0-alpha.2 nằm trong lớp CSS riêng.

## Thành phần

| Thành phần | Quy tắc và tương tác |
| --- | --- |
| Điều hướng | Hiển thị theo vai trò. Ưu tiên thông báo và đổi chế độ màu trên màn hình hẹp. Phím Escape đóng menu. |
| Nút và biểu mẫu | Nút hành động thường cao tối thiểu 46 px, nút biểu tượng 40 px. Nhãn nối với trường nhập, viền focus vàng đồng và thông báo lỗi bằng chữ. |
| Trục thời gian | Năm, điểm mốc và thẻ tranh. Thu phóng 60–160%, kéo ngang, đổi dọc hoặc xem toàn cảnh. Bản đồ nhỏ đưa mốc đã chọn vào vùng nhìn. |
| Thư viện | Tìm theo tên hoặc năm, lọc theo giai đoạn. Hộp thoại phủ màn hình có chú thích, nguồn và phím trái, phải, Escape. |
| Sơ đồ | Nhãn cạnh chọn được bằng chuột và bàn phím. Màu viền phân biệt nguyên nhân, mốc đang chọn và hệ quả. Nhãn năm lấy màu giai đoạn. Bên dưới có giải thích bằng chữ. |
| Phiếu trả lời | Số câu có trạng thái đang xem, đã làm hoặc gắn cờ. Nhóm đúng/sai dùng bốn cặp radio. Hiện đáp án trong luyện tập hoặc sau khi nộp. |
| Trạng thái | Có chỉ thị chờ, trống, lỗi, thử lại, xác nhận thay đổi và thông báo kết quả. Chuyển động tôn trọng cài đặt hệ thống và tùy chọn trong ứng dụng. |

## Hình ảnh và bàn giao

35 tranh sự kiện tỉ lệ 5:3 ở [assets/images](../assets/images/) dùng cùng cách dựng nhiều lớp như tranh chính. Biểu tượng, huy hiệu và họa tiết ở [assets/icons](../assets/icons/). Tranh là minh họa nghệ thuật, không đại diện cho ảnh tư liệu gốc.

[Bảng SVG](figma-kit.svg) chứa các nhóm màu, chữ, nút và thẻ mẫu có thể chỉnh trong phần mềm thiết kế vector. [Tình trạng liên kết Figma](figma-link.txt). Bộ [ảnh màn hình](mockups/) đặt tên theo trang, chiều rộng và chủ đề. Hậu tố `-flow` dùng cho trạng thái tương tác. Tất cả 23 cặp ảnh có liên kết trong [danh mục màn hình](../docs/screen-list.md).
