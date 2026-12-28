# Sử Ký Số · Hệ thống thiết kế

[Trang chủ sáng](mockups/index-1440-light.jpg) · [Trang chủ tối](mockups/index-1440-dark.jpg) · [Máy tính bảng](mockups/index-768-light.jpg) · [Điện thoại](mockups/index-390-light.jpg) · [Bảng mẫu SVG](figma-kit.svg)

Năm và tên sự kiện đứng trước phần diễn giải. Nền giấy ấm, dấu son và đường viền đồng phân cấp nội dung. Ngọ Môn tách lớp, hoàng hôn Thung Nham và vòng trống đồng tạo điểm nhận diện trên trang chủ. Khối trưng bày dùng nền xanh mực, chữ kem và màu vàng nhạt cho thao tác chính. Trang học và quản trị ưu tiên khoảng trống cho nội dung, biểu mẫu và biểu đồ.

Khi khảo sát, nhóm xem cách [Wonders of Vietnam](https://artsandculture.google.com/project/wonders-of-vietnam) dẫn từ phong cảnh đến câu chuyện, cách [Rijksmuseum](https://www.rijksmuseum.nl/en/collection) tổ chức bộ sưu tập và cách [The Met](https://www.metmuseum.org/art/collection) đưa người đọc từ kết quả tìm kiếm tới hồ sơ. Thiết kế trong kho dùng nhận diện riêng của Sử Ký Số và nguồn ảnh ghi ở cuối trang.

## Bảng màu

[Token gốc](../css/tokens.css) chứa 21 biến dùng chung. Chủ đề mặc định theo hệ điều hành. Người dùng có thể đổi sáng và tối ở đầu trang, lựa chọn được lưu trong trình duyệt.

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

- **Playfair Display** (`--display`) cho tiêu đề triển lãm, tên các phòng, thẻ ảnh và phần chữ nghiêng trên trang chủ. Tiêu đề lớn dùng `clamp(3.6rem, 5.95vw, 6.1rem)` và thu gọn riêng ở màn hình hẹp.
- **Merriweather** (`--serif`) cho số liệu, năm, tiêu đề học tập và các thành phần cần đọc lâu. Có phông dự phòng Georgia và serif.
- **Be Vietnam Pro** (`--sans`) dùng cho đoạn văn, nút, nhãn và bảng. Thân bài 1 rem, chiều cao dòng 1,65. Có bốn cỡ tùy chọn từ 90% đến 120%. Phông dự phòng system-ui và sans-serif.
- Phông WOFF2 lưu cục bộ, phân bộ ký tự bằng [fonts.css](../css/fonts.css). Giấy phép [Playfair Display](../assets/fonts/playfair-OFL.txt), [Merriweather](../assets/fonts/merriweather-OFL.txt) và [Be Vietnam Pro](../assets/fonts/bevietnampro-OFL.txt).
- Khung chính rộng tối đa 1.310 px. `--gutter` biến thiên từ 18 đến 100 px. Thẻ có viền 1 px, `--radius` 16 px, đệm 18–30 px, `--shadow` điều chỉnh theo nền thẻ.
- Flexbox và Grid đổi bố cục chính ở 1.100, 960, 800 và 680 px. Quy tắc hẹp hơn dành cho điện thoại nhỏ. [Bố cục](../css/style.css) và [quy tắc đáp ứng](../css/responsive.css) được nạp sau token. Bootstrap 6.0.0-alpha.2 nằm trong lớp CSS riêng.

## Ảnh và chuyển động

[Trang chủ](../css/museum.css) xếp ảnh hoàng hôn, vòng trống đồng, công trình đã tách nền và lớp phủ tương phản dưới tiêu đề. Khung đầu tải ưu tiên hai tệp WebP. Ba phong cảnh sau chỉ tải khi cần. Di chuột làm các lớp dịch chuyển nhẹ theo hai hướng. Chuyển cảnh sau 11,5 giây, tạm dừng khi vùng ảnh ra khỏi màn hình, khi mở hành trình hoặc khi tab trình duyệt bị ẩn.

[Hành trình](../css/tour.css) có bảy chặng. Mỗi chặng dùng dữ liệu từ cùng hồ sơ sự kiện trên trục và hiển thị trong 10,5 giây khi phát tự động. Chọn năm, vuốt hay dùng phím mũi tên để dừng và đọc. Khi đóng hộp ảnh bằng Escape, tiêu điểm quay về nút mở và cảnh giữ nguyên để người dùng bàn phím tiếp tục đọc. Chặng cuối giữ nguyên cho đến khi phát lại. Tùy chọn giảm chuyển động của trình duyệt và ứng dụng tắt hiệu ứng, giữ điều khiển thủ công.

[Bộ sưu tập](../css/collections.css) dùng lưới ba, hai hoặc một cột. Nút ảnh giữ tên, thời gian, hình và mô tả nguồn. Khi phóng to, thao tác kéo di chuyển trong ảnh. Ở bốn mốc có cặp ảnh trên trang chủ, thanh kéo điều chỉnh tỉ lệ tranh và ảnh. Nhãn ảnh luôn dùng thời gian chụp, đặc biệt với Dinh Độc Lập năm 2019 và Hà Nội năm 2025. [Xem mẫu đối chiếu](mockups/comparison-1440-flow.jpg).

[Không gian học tập](../css/reading-room.css) dùng ảnh theo từng chức năng. [Chuyển động](../css/motion.css) giúp nhận ra mốc đang chọn, quan hệ đang truy vết và lượng bài đã hoàn thành. Khi ngừng hoạt ảnh, màu sắc, chữ và đường viền vẫn thể hiện trạng thái.

## Thành phần

| Thành phần | Quy tắc và tương tác |
| --- | --- |
| Điều hướng | Hiển thị theo vai trò. Ưu tiên thông báo và đổi chế độ màu trên màn hình hẹp. Phím Escape đóng menu. |
| Nút và biểu mẫu | Nút hành động thường cao tối thiểu 46 px, nút biểu tượng 40 px. Nhãn nối với trường nhập, viền focus vàng đồng và thông báo lỗi bằng chữ. |
| Trục thời gian | Năm, điểm mốc và thẻ tranh. Thu phóng 60–160%, kéo ngang, đổi dọc hoặc xem toàn cảnh. Bản đồ nhỏ đưa mốc đã chọn vào vùng nhìn. |
| Thư viện | Tranh lọc theo giai đoạn. Ảnh lọc theo kiến trúc, phong cảnh hoặc tư liệu. Tìm không dấu, phóng to, vuốt, dùng phím trái, phải và Escape. |
| Sơ đồ | Nhãn cạnh chọn được bằng chuột và bàn phím. Màu viền phân biệt nguyên nhân, mốc đang chọn và hệ quả. Nhãn năm lấy màu giai đoạn. Bên dưới có giải thích bằng chữ. |
| Phiếu trả lời | Số câu có trạng thái đang xem, đã làm hoặc gắn cờ. Nhóm đúng/sai dùng bốn cặp radio. Hiện đáp án trong luyện tập hoặc sau khi nộp. |
| Trạng thái | Có chỉ thị chờ, trống, lỗi, thử lại, xác nhận thay đổi và thông báo kết quả. Chuyển động tôn trọng cài đặt hệ thống và tùy chọn trong ứng dụng. |

## Hình ảnh và bàn giao

19 ảnh có [thông tin quyền sử dụng](../docs/photo-credits.md) và các bản WebP trong [museum](../assets/images/museum/). 35 tranh sự kiện tỉ lệ 5:3 ở [assets/images](../assets/images/) đi kèm [bản thu nhỏ 520 × 312](../assets/images/thumbs/) cho danh sách, thẻ và nút sơ đồ. Hồ sơ và trình xem gọi bản SVG. Biểu tượng, huy hiệu và họa tiết ở [assets/icons](../assets/icons/). Người xem nhận biết tranh từ nhãn minh họa. Ảnh chụp có thông tin thời gian và tác giả.

[Bảng SVG](figma-kit.svg) chứa các nhóm màu, chữ, nút và thẻ mẫu có thể chỉnh trong phần mềm thiết kế vector. [Tình trạng liên kết Figma](figma-link.txt). Bộ [72 ảnh màn hình](mockups/) đặt tên theo trang, chiều rộng và chủ đề. Hậu tố `-flow` dùng cho trạng thái tương tác. Tất cả 23 cặp ảnh có liên kết trong [danh mục màn hình](../docs/screen-list.md).
