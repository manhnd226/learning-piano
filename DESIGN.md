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
  skin: "#E8B38D"
  skin-line: "#A9694A"
  nail: "#FBE3D8"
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

## Ngôn ngữ

Nút đổi ngôn ngữ là Button ghost có biểu tượng và mã EN hoặc VI, đặt trước Đăng xuất ở đầu trang và cạnh logo ở trang đăng nhập. Nhãn cho trình đọc màn hình viết bằng ngôn ngữ sắp chuyển tới. Đổi ngôn ngữ không tải lại trang, giữ bước đang học và kết nối MIDI. Tiếng Anh dùng C D E thay Đô Rê Mi, L và R thay T và P, giữ nguyên màu left và right.

## Phòng đàn

Dùng Tabs của shadcn cho Thiết lập, Chơi tự do và Luyện tập. Điều chỉnh tốc độ bằng Slider cùng hai nút tăng giảm. Dùng Select cho cổng và số chỉ nhịp, Switch cho tùy chọn bật tắt. Vùng chạm cao ít nhất 44px. Trên màn hình thấp, ưu tiên nhìn thấy cả bàn phím lẫn nút bắt đầu.

Canvas dùng màu foreground cho phím trắng, background và card cho phím đen. Phím đang giữ chuyển sang primary và hạ xuống một chút. Nốt còn ngân dùng success. Dòng bên dưới ghi tên nốt và trạng thái pedal. Giữ nhãn Đô giữa C4 ở cả hai mức phóng. Không dùng màu tay trái và tay phải để suy đoán tay người chơi.

## Luyện tập

Đặt phát và tạm dừng cùng hàng với lựa chọn chế độ và tay. Dùng Sheet của shadcn cho đoạn A–B, lặp và các lớp gợi ý. Khi mở bảng, tạm dừng để người học có thời gian đọc. Trên màn hình hẹp, tách hai Select xuống hàng thứ hai.

Khuông SVG trên nền background dùng vạch primary. Nốt rơi canh theo hình học phím, ghi T trên nền left và P trên nền right với chữ background. Thời lượng quyết định chiều dài thanh. Giữ tên nốt đích bằng chữ trong Chờ đúng nốt và Chờ nốt theo nhịp. Biểu diễn ẩn vạch, nốt rơi và phản hồi tức thời.

## Giáo trình

Trang chủ ưu tiên bài đang học và giải thích lý do đề xuất. Hiển thị số bài đã hoàn thành kèm Progress của shadcn. Dùng Accordion cho từng chương, lỗi thường gặp và lịch sử. Mỗi bài có bốn bước rõ ràng, đánh dấu bước hiện tại bằng chữ và viền primary, bước đã qua bằng dấu kiểm và success. Các bước đã mở là nút bấm được, phím ← → chuyển qua lại giữa chúng. Khóa chuyển bước khi đang chơi hoặc phát mẫu. Khi đàn mô phỏng, thanh trượt hoặc bảng đang mở giữ focus, mũi tên thuộc về thành phần đó.

Trong chương Tiết tấu, mỗi ô là một phách và ghi cách đếm phía trên tên nốt. Các nốt trong ô xếp ngang theo thứ tự chơi. Chỉ xếp dọc khi nhấn cùng lúc.

Phần giải thích có hình minh họa cạnh ví dụ, chuyển hình lên trên ở màn hình dọc. Đặt điều khiển và phản hồi sát bàn phím. Khi tự tìm nốt, bỏ chấm chỉ phím và nhãn quãng tám. Phân biệt tự đánh giá, mô phỏng và MIDI bằng chữ. Luôn hiển thị trạng thái đồng bộ.

Bài về đặt ngón, luồn ngón và dời tay dùng bàn tay động nhìn từ trên xuống. Bàn tay dùng skin, skin-line và nail. Cổ tay áo và vùng tay sắp đến dùng right cho tay phải, left cho tay trái. Phím đang nhấn dùng primary. Ngón cái dưới lòng bàn tay vẽ bằng nét đứt. Luôn kèm câu mô tả động tác, nút dừng và nút xem từng động tác. Không tự chạy khi thiết bị yêu cầu giảm chuyển động.

Nút Hướng dẫn dùng Button viền, mở Sheet từ dưới để bàn phím nằm trong tầm nhìn. Progress đi cùng số bước bằng chữ. Trong lượt thử 05–06, chấm màu primary chỉ cả cụm rồi từng phím. Ghi rõ tay, hướng đi và trạng thái không tính điểm. Đóng bảng phải dừng giọng đọc và trả lại bài đang học. Khi đang chơi hoặc phát mẫu, dừng trước khi mở hướng dẫn.

### Gia sư trong bài học

Trong Sheet Hướng dẫn, dùng Tabs cho Từng bước và Gia sư. Đặt nguồn phím, số bước và Progress trước bàn phím. Tên ngón và số ngón được tô sáng khi có chỉ dẫn cụ thể. Dùng viền primary và câu hướng dẫn khi chọn Chỉ cách tập, giữ mọi điều khiển trong tầm chạm. Không tự chuyển focus bàn phím khi người học đang chơi.

Lượt thử không tính điểm. Hiển thị phản hồi ngay dưới phím. Khi có lỗi lặp lại, đề xuất nghe chậm hoặc chia nhỏ. Tách giọng đọc tại máy khỏi Live. Khi Live dẫn học, dùng viền primary cho đúng một phím hoặc nút được nhắc tới. Chỉ chỗ và nghe mẫu chạy ngay. Chia nhỏ và Tập lại cần nút Đồng ý có tên thao tác và lựa chọn Bỏ qua. Hiện lời Gemini bằng chữ, ghi rõ lúc không gửi tiếng mic.

## Thư viện

Dùng Tabs của shadcn cho Có sẵn và Của tôi. Giữ ô tìm kiếm, Yêu thích và Bộ lọc cạnh nhau khi đủ chỗ. Thẻ bản nhạc dùng nền card, tên bài theo kiểu chữ tiêu đề, kỹ năng và thời lượng theo kiểu chữ nội dung. Nút mở hoặc tập tiếp ghi rõ đoạn A–B. Đưa nguồn và quyền vào Accordion. Chuyển lưới hai cột thành một cột khi màn hình rộng tối đa 900 px.

Trong Có sẵn, đặt hàng nút chọn nhanh theo phong cách ngay dưới thanh tìm kiếm. Dùng Button outline, nút đang chọn có chữ và viền primary cùng aria-pressed. Xếp bài quen thuộc trước. Khi không tìm thấy bài, cho xóa bộ lọc hoặc nhập tệp.

Mở bộ lọc và nhập tệp trong Sheet. Dùng Input, Select và Switch có tên tiếng Việt. Hiện cảnh báo trước xác nhận. Dấu ? trên nốt màu primary chỉ tay chưa xác định. Luôn kèm chữ giải thích khi khuông là bản ước lượng.

## Gia sư

Trang /tutor ưu tiên buổi tập. Trên màn hình rộng, đặt kế hoạch bên trái và khung hỗ trợ bên phải. Ở chiều rộng tối đa 930 px, xếp thành một cột với liên kết Hỏi gia sư ở đầu trang. Progress ghi rõ số mục đã hoàn thành. Mục tiếp theo dùng viền border, nền card pha primary và nút chính. Mục đã xong và bỏ qua có nhãn riêng, cho mở lại.

Dùng Select cho thời lượng và kỹ năng. Tách hướng dẫn tại máy, Chat và Live bằng Tabs. Dùng Accordion cho ví dụ và lỗi thường gặp. Lần đầu, đặt nút Đồng ý sau thông báo về dữ liệu. Các lần sau không hỏi lại. Khi đang thu, luôn có trạng thái bằng chữ và nút Tắt mic. Trong phòng luyện, mở Sheet để tạm dừng và xác nhận từng lệnh trước khi áp dụng.

### Trợ lý nổi

Nút Hỏi AI bo tròn nằm ở góc dưới bên phải của mọi trang sau đăng nhập, dưới lớp Sheet. Khung mở rộng tối đa 360 px, không làm mờ hay khóa trang, thu gọn được trong khi Live vẫn chạy. Khi thu gọn, nút ghi Live đang mở. Ẩn nút lúc đang chơi hoặc phát mẫu nếu Live không chạy. Điều khiển được nhắc tới có viền primary 3 px. Chừa khoảng trống cuối trang để nút không che nội dung.

## Khuông bài học và mục tiêu

Đặt khuông cạnh mục tiêu trên màn hình rộng, đưa lên trước phần giải thích khi màn hình hẹp. Đi kèm tên nốt bằng chữ. Ký hiệu T và P cùng màu tay trái và tay phải giúp phân biệt các nốt cùng phách. Chọn tác phẩm mục tiêu bằng Sheet với Select cho bài bổ trợ và hai mốc ô nhịp.

Trong thanh công cụ, chỉ áp dụng khoảng đệm ngang của Button cho `[data-slot="button"]`. Giữ nút tròn của Switch cách mép trái 4 px khi tắt và cách mép phải 4 px khi bật. Kiểm tra cả hai trạng thái sau khi đổi CSS.

## Kiểm tra
Giữ chữ có dấu, tương phản 4,5:1, thứ tự Tab và thao tác cảm ứng. Tránh chuyển động nền trong lúc luyện, hỗ trợ giảm chuyển động. Không hardcode bảng màu trong component. Đối chiếu [màn hình](docs/plans/giao-dien.md) sau khi xoay iPad.
