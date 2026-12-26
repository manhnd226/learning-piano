# Giao diện Premium Cinematic

[Quay lại kế hoạch tổng thể](README.md)

## Hai tệp ở thư mục gốc từ Phase 01

- **DESIGN.md** theo [đặc tả Google Labs](https://github.com/google-labs-code/design.md). Dùng YAML frontmatter cho màu, kiểu chữ, kích thước, khoảng cách và bo góc. Markdown giải thích bố cục, trạng thái, quy tắc nên làm và tránh, ví dụ cho tay trái/phải, focus và chuyển động. Khi triển khai, chuyển quy chuẩn hình ảnh bên dưới sang tệp này và giữ liên kết tại đây để tránh hai bản khác nhau.
- **AGENTS.md** theo [quy ước AGENTS.md](https://agents.md/). Chỉ dẫn ngắn đến Master Plan, phase đang làm và lệnh kiểm tra thực tế. Trước khi sửa UI, đọc DESIGN.md, xem component shadcn sẵn có và dùng biến theo vai trò. Khi đổi quy tắc chung, cập nhật DESIGN.md và mã cùng lần thay đổi.
- **Kiểm tra tự động** chạy lint định dạng DESIGN.md và đối chiếu token với biến CSS. Canvas đọc cùng màu từ theme khi khởi tạo hoặc đổi theme. Thử thay đổi sai một màu để kiểm tra phát hiện lỗi. Khi bàn giao UI, đối chiếu ảnh desktop và iPad với checklist cuối trang.

## Luồng và màn hình

| Đường dẫn dự kiến | Việc chính | Khi chưa có dữ liệu hoặc gặp lỗi |
|---|---|---|
| /login | Đăng nhập Google | Giải thích tài khoản không được phép, cho đổi tài khoản |
| /setup | Thử phím, pedal, tiếng đàn, độ trễ | Hướng dẫn cáp, quyền MIDI, chọn lại cổng, ghép máy |
| / | Mở bài tiếp theo và xem lý do | Bắt đầu làm quen đàn |
| /learn và /learn/[id] | Xem chương, học từng bước, tự kiểm tra | Cho quay lại ví dụ hoặc xem kỹ năng nền |
| /practice/[id] | Tập từng tay, lặp ô nhịp và xem lỗi | Dừng khi mất đàn, giữ nguyên vị trí |
| /technique | Chọn kỹ năng, tốc độ và mẫu luyện | Đề xuất bài năm ngón |
| /library | Lọc trình độ, phong cách, nguồn và nhập file | Hiện bài mẫu và hướng dẫn nhập |
| /tutor | Chat và bật Live | Hướng dẫn tại máy khi dịch vụ gián đoạn |
| /progress | Xem lịch sử, độ chính xác và kỹ năng | Phân biệt chưa đo với điểm thấp |
| /settings | Thiết bị, gợi ý, âm thanh và quyền riêng tư | Kiểm tra lại thiết bị, đặt lại tùy chọn |

## Ngôn ngữ hình ảnh

Xem [DESIGN.md](../../DESIGN.md) cho quy chuẩn và token đang dùng.

## Màn hình ngang khi tập

| Vùng | Nội dung và tương tác |
|---|---|
| Thanh trên | Quay lại, tên bài, thiết bị và trạng thái lưu |
| Khuông | Hai khóa nhạc, vạch hiện tại, chọn ô A và B |
| Nốt rơi | Cao độ thẳng hàng với phím, độ dài biểu thị thời lượng |
| Phím | Toàn bộ 88 phím hoặc phóng vùng đang tập, giữ Đô giữa làm mốc khi có thể |
| Điều khiển | Phát, dừng, lặp, BPM, chọn tay và mở bảng gợi ý |

Trên iPad dọc, thu điều khiển phụ vào bảng trượt, giữ nút tạm dừng và trạng thái MIDI luôn thấy được. Cho thay đổi tỷ lệ khuông và nốt rơi, tắt tên nốt, đổi Đô–Rê–Mi và C–D–E, ẩn số ngón. Đổi kích thước giữ nguyên ô nhịp.

## Kiểm tra thiết kế

- [ ] Chụp 1366×768, 1024×768 và 768×1024. Kiểm tra xoay màn hình và zoom. Phím đen vẫn khớp đường nốt rơi.
- [ ] Chữ thường đạt tương phản mục tiêu 4,5:1. Vùng chạm chính ít nhất 44×44 CSS px. Có focus rõ, bàn phím điều khiển được và chế độ giảm chuyển động.
- [ ] Canvas có trạng thái tương đương bằng văn bản cho nốt đích, kết quả và kết nối. Tránh đọc liên tục từng khung hình.
