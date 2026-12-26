# Rà soát trước production · 26/12/2026

[Master Plan](README.md) · [Vận hành VPS](../van-hanh.md) · [Biên bản Phase 08](08-van-hanh.md)

Đã rà soát tám phase tại mốc `8a1e4ea` cùng các thay đổi sau checkpoint. Có thể thử nội bộ trên localhost. Chưa đủ bằng chứng nghiệm thu bản đầy đủ trên tên miền thật.

## Trước lần mở tên miền cho chủ tài khoản

1. **Hạ tầng và đăng nhập** · Xác nhận DNS, TLS, NPM, alias mạng, dung lượng, quyền ghi và image ID trên VPS. Chạy smoke từ mạng ngoài qua HTTPS. Kiểm tra Google đúng chủ, từ chối tài khoản khác, hết phiên, đăng xuất và đăng nhập lại. Chưa có kết quả tài khoản Google thật.
2. **Dữ liệu** · Chốt nơi lưu, khóa riêng và lịch sao lưu. Diễn tập migration và rollback trên bản sao kích thước thực. So tệp gốc, số lượt, mục tiêu và khả năng đăng nhập trước khi đổi lưu lượng. Các số đo local chỉ áp dụng cho DB thử nhỏ. Chưa có lịch sao lưu tự động.
3. **Cấu hình phát hành** · Giữ `COURSE_RELEASE=2` và Gemini tắt trong buổi đầu. Biến này giới hạn bài học, thư viện vẫn hiển thị 61 bản. Kiểm tra từng bản nếu cần giới hạn nội dung xuất hiện trên máy chủ.

## Đối chiếu từng phase

| Phase | Bằng chứng trong repo | Việc cần hoàn thiện |
|---|---|---|
| [01](01-nen-tang.md) | Better Auth, ghim Google sub, kiểm thử chủ và phiên, Docker kiểm tra redirect giả | Thử đăng nhập, MIDI và mic cùng lúc trên ba thiết bị. iPad chưa có cầu nối máy tính. Nếu USB thất bại, cần triển khai và thử ghép thiết bị trước khi xác nhận hỗ trợ đầy đủ. |
| [02](02-dan.md) | Hình học 88 phím, MIDI mô phỏng, WebKit cảm ứng, báo cáo độ trễ và số đo lịch nhịp ở Phase 02 | Từng máy thử 30 lần nhấn/nhả, 5 hợp âm, 5 lần pedal, rút cáp, khóa màn hình và nghe loa. Ghi riêng P50/P95 phím đến khung hình, mục tiêu P95 dưới 35 ms. |
| [03](03-luyen-tap.md) | Bốn chế độ, đổi tay, lặp A–B, khuông và nốt rơi, mất kết nối và hàng đợi | Chơi liên tục 30 phút mỗi thiết bị. Đo FPS và độ trôi, kiểm tra nốt kẹt, lượt bị mất. Mục tiêu 60 FPS máy tính và ít nhất 30 FPS iPad. |
| [04](04-giao-trinh.md) | Bài 01, 07, 24, Chrome sang WebKit, mất mạng, hướng dẫn các bước và tập thử riêng 05–06 | Nhờ người mới thử tìm cụm đen không có chấm gợi ý. Xác nhận đổi máy thật vẫn đúng bước. Phase 09 đã bổ sung lượt thử theo bài. Cần kiểm chứng khả năng tự học với người mới. |
| [05](05-thu-vien.md) | MIDI loại 0/1, XML, từ chối lỗi và trùng, đối chiếu bản gốc sau phục hồi | Thử bản phối người học có quyền sử dụng. MusicXML chỉ giữ ký hiệu pedal trong tệp gốc, chưa nhập MXL nén. Hai nhạc phim yêu thích chưa có bản phối tích hợp. |
| [06](06-gia-su.md) | Kế hoạch tại máy, kiểm thử quota, lỗi, Live và mic mô phỏng. Lệnh phòng luyện có xác nhận | Kiểm tra riêng model Chat, Live và hạn mức tài khoản trước khi bật. Cờ xác nhận trong cấu hình không kiểm chứng chi phí. Nút hướng dẫn dùng giọng cục bộ tùy thiết bị. Phase 09 đã thêm lệnh Live có xác nhận trong lượt thử. Chưa kiểm chứng trên tài khoản thật. |
| [07](07-noi-dung.md) | [Ma trận](ma-tran-07.md), 168 bài, 336 bài tập, 32 bản. Kiểm tra đối chiếu nốt XML và dữ liệu phát | Chờ duyệt sư phạm, thuật ngữ, ngón tay, quyền sử dụng, nghe từng bản và chơi đầu, giữa, cuối mỗi chương. Mở dần bản 3 đến 8 sau rà soát. |
| [08](08-van-hanh.md) | Docker non-root, health, DB qua restart, kiểm tra toàn vẹn, sao lưu mã hóa và phục hồi sang volume riêng | Thực hiện các bước hạ tầng và dữ liệu ở trên. Ghi ngày, image, kết quả và thời gian khôi phục trên VPS. |

## Các thay đổi sau checkpoint

- Hướng dẫn bài 05–06 tách phần tập không tính điểm khỏi lượt chính. Chỉ khi người học bật giọng đọc mới dùng giọng Việt cục bộ. Không thu mic hoặc gửi nội dung sang Gemini.
- Khi quay lui giáo trình, lịch sử vẫn hiện bài chưa mở nhưng không còn đường dẫn lỗi. Kế hoạch ngày tạm ẩn mục trỏ đến bài chưa mở. Nếu chưa thay thế mục này, chuyển về bản mới sẽ thấy lại trạng thái đã chốt.
- Tách kiểm tra khởi động dùng Node khỏi điểm vào chung với Edge. Khi không đặt biến phiên bản, production dùng cùng mốc 24 bài với Compose.

## Phiếu nghiệm thu thật

Ghi phiên bản OS, trình duyệt, đường USB, release, ngày và người thử. Đánh dấu riêng từng đường truyền. Nếu không hỗ trợ, ghi rõ điểm dừng thay vì điền số đo mô phỏng.

| Máy và đường kết nối | Google + MIDI + mic | Nhấn/nhả, hợp âm, pedal | P50 / P95 (ms) | FPS, độ trôi sau 30 phút | Rút cáp, mất mạng, mở lại |
|---|---|---|---|---|---|
| MacBook · USB | Chưa thử | — | — | — | — |
| Windows · USB | Chưa thử | — | — | — | — |
| iPad · USB | Chưa thử | — | — | — | — |
| iPad · cầu nối nếu cần | Chưa triển khai | — | — | — | — |

**Buổi thử cho người mới** · Mở bài 05, nhờ người học tự nói cách phân biệt hai và ba phím đen. Quan sát họ đổi cụm, nhấn rồi nhả từng phím. Ở bài 06, thử đi ngược bằng tay trái và cố tình chọn nhầm cụm một lần. Đóng hướng dẫn, làm lại không có chấm vàng, sau đó mở máy khác để kiểm tra tiến độ. Ghi bước nào còn cần người khác giải thích. MIDI không xác nhận được ngón tay thực tế.

## Kiểm tra sau thay đổi

`pnpm check` đạt 37/37, build Next.js và Docker thành công. `pnpm smoke` từng hết thời gian khi chờ phản hồi gõ nhịp trong lúc build, chạy lại đạt. `pnpm test:practice`, `pnpm test:touch`, `pnpm test:learn` và Docker smoke đều đạt. Bài 05 thử chạm, bài 06 dùng MIDI mô phỏng. Cả bốn bài tập đều thử sai cụm và sửa lại, so số sự kiện SQLite trước và sau hướng dẫn. DB thử phục hồi có 1 tệp, 3 lượt phòng luyện và 17 sự kiện học. Thử giọng đọc với API mô phỏng, chưa nghe giọng Việt trên thiết bị thật.
