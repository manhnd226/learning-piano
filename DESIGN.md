---
version: alpha
name: Aria Piano
colors:
  background: "#090B0F"
  card: "#111722"
  foreground: "#F5F1E8"
  primary: "#D4B483"
  muted: "#ACB4C2"
  border: "#343B46"
  left: "#60A5FA"
  right: "#FBBF24"
  success: "#8EDAC2"
  destructive: "#FF9D91"
typography:
  headline:
    fontFamily: Lora
    fontSize: 56px
    fontWeight: 500
  body:
    fontFamily: Be Vietnam Pro
    fontSize: 16px
    fontWeight: 400
rounded:
  md: 12px
spacing:
  md: 16px
---
# Aria Piano

## Bố cục
Premium Cinematic. Một sân khấu tối với ánh champagne, khoảng thở rộng, nhạc cụ là tâm điểm. Login đặt lời chào bên trái và đàn bên phải. Màn hình hẹp xếp dọc. Phòng thử ưu tiên phím và trạng thái tín hiệu, mỗi vùng chỉ có một hành động chính.

## Thành phần
Tiêu đề Lora co giãn 36–56px. Nội dung Be Vietnam Pro 16px. Button shadcn cao tối thiểu 44px. Dùng primary cho hành động chính và viền focus cách 4px. Nhãn trạng thái kèm chữ, lỗi kèm hướng giải quyết. Dùng T và P cùng màu left và right khi phân tay. Canvas lấy biến CSS từ theme.

## Kiểm tra
Giữ chữ có dấu, tương phản 4,5:1, thứ tự Tab và thao tác cảm ứng. Tránh chuyển động nền trong lúc luyện, hỗ trợ giảm chuyển động. Không hardcode bảng màu trong component. Đối chiếu [màn hình](docs/plans/giao-dien.md) sau khi xoay iPad.
