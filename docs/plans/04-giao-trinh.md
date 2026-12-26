# 04 · 24 bài đầu tiên

[Master Plan](README.md) · Dùng phòng tập [03](03-luyen-tap.md) và bảng tiến độ trong [kiến trúc](kien-truc.md).

**Mục tiêu** là một người chưa biết đọc nhạc có thể tự học từ lúc cắm đàn đến khi chơi một câu ngắn theo nhịp và biết nên tập gì tiếp.

## Nội dung đề xuất

| Bài | Chủ đề theo thứ tự | Bằng chứng hoàn thành |
|---|---|---|
| 01–04 | Kết nối, ghế và khoảng cách, thả lỏng vai và cổ tay, số ngón | Tự kiểm tra tư thế theo minh họa và thử phím |
| 05–08 | Nhóm hai phím đen, nhóm ba phím đen, Đô giữa, nhận biết quãng tám | Tìm lại mốc khi tắt gợi ý |
| 09–12 | Tay phải, tay trái, nhấn và thả, thử pedal vang | Đánh và nhả phím theo yêu cầu |
| 13–16 | Tên nốt, chuyển động lên xuống, bước liền, bước nhảy | Đọc và chơi câu ngắn |
| 17–20 | Phách đều, trường độ, dấu nghỉ, đếm vào | Vào đúng phách sau khoảng nghỉ |
| 21–24 | Mẫu năm ngón, đổi tay, câu nhạc phim nguyên bản, tự kiểm tra | Tập từng câu, ghép đoạn rồi thử khi giảm gợi ý |

## Trình tự

1. Định nghĩa mỗi bài bằng mã ổn định, phiên bản, mục tiêu, kỹ năng nền, giải thích ngắn, minh họa, ví dụ, hai bài tập, lỗi thường gặp, lời sửa và tiêu chí hoàn thành. Kiểm tra nội dung lúc build.
2. Dựng một bài mẫu “Tìm Đô giữa”. Chỉ nhóm hai phím đen, cho người học tự tìm, phản hồi cao/thấp và thử lại không gợi ý. Kiểm tra nhầm Đô ở quãng tám khác. Sau khi đạt, mở rộng đủ 24 bài và 48 bài tập.
3. Lưu sau mỗi bước. Với tư thế và ngón tay, dùng tự đánh giá có hình minh họa. Với bài MIDI, lưu BPM, gợi ý đã bật và kết quả. Không quy đổi tự đánh giá thành điểm MIDI.
4. Trang chủ đề xuất bài tiếp theo theo điều kiện nền. Cho chọn lại bài bất kỳ. Đồng bộ theo lượt duy nhất, giữ lịch sử khi hai thiết bị cùng gửi và tránh nhân đôi điểm.
5. Phát hành thử nội bộ 24 bài. Quan sát người mới đi qua bài 01, 07 và 24, ghi lại thuật ngữ hoặc thao tác phải hỏi thêm.

## Nghiệm thu

- [x] Có 24 mã bài và 48 bài tập riêng, đủ hướng dẫn tiếng Việt. Mỗi thuật ngữ có giải thích khi xuất hiện lần đầu.
- [x] Có thể học lại không mất kết quả trước. Tắt mạng sau khi tải bài, hoàn tất lượt rồi kết nối lại chỉ tạo một bản ghi.
- [ ] Chuyển Mac sang iPad thấy đúng bài, bước và lịch sử. Mất mạng hiển thị rõ trạng thái chưa đồng bộ.
- [x] Khi phiên bản nội dung lỗi, quay về bản trước và giữ lịch sử của cả hai phiên bản.

## Bàn giao ngày 26/12/2026

Mốc Phase 03 là `bec5c9c`. Mở [trang chủ](http://localhost:3100/) để học tiếp hoặc [giáo trình](http://localhost:3100/learn) để chọn bài. Trang chủ ưu tiên bài chưa đạt có đủ điều kiện nền. Học lại tạo lượt mới và giữ bằng chứng đã đạt. Hoàn thành từng bài chỉ được tính một lần trong tổng số 24 bài.

- [Nội dung](../../src/lib/learn/course.ts) gồm sáu chương, 24 mã bài và 48 mã bài tập. Bài cuối dùng câu nhạc nguyên bản Chân trời mở ra. `pnpm build` kiểm tra thứ tự, điều kiện nền, mã, mô tả và dữ liệu phím trước khi đóng gói.
- [Phòng học](../../src/components/learn/room.tsx) có hình minh họa, ví dụ, hai bài tập và kết quả. Tự đánh giá không có điểm phím. Khi chơi tự do theo chỉ dẫn, nhấn và nhả đúng nốt để tiến. Lượt tự tìm phải đúng từ đầu. Bài theo nhịp dùng bộ đếm và bộ ghép nốt của phòng luyện với bốn phách đếm vào. Bài 12 kiểm tra thứ tự nhấn, đạp, nhả phím và nhả pedal. Kết quả mô phỏng luôn ghi riêng.
- [Tiến độ](../../src/lib/learn/progress.ts) tính từ lịch sử trong bảng `learning_events` theo tài khoản, bài và phiên bản. Mỗi bước có UUID. Gửi trùng nội dung trả 204, xung đột trả 409. Trang giữ lượt chờ trong IndexedDB theo tài khoản, thử lại khi có mạng, trở lại cửa sổ hoặc mở bài. Phạm vi ngoại tuyến là bài đã tải.
- Bản 2 làm rõ minh họa bằng lời ở bài 07. Đặt `COURSE_RELEASE=1` để quay lại bản 1. Khi dùng Compose, tạo lại dịch vụ với cấu hình mới và giữ nguyên volume. Đổi phiên bản giữ lịch sử của cả hai bản và xét tiêu chí của bản đang chọn.
- `pnpm test:learn` mở máy chủ thử riêng trên cổng 3199. Kiểm tra bài 01, 07 và 24, đồng bộ qua Chrome và WebKit, mất mạng, học lại và MIDI mô phỏng. Ảnh ở test-results cho 1366×768, 1024×768, 768×1024 và 390×844. `pnpm check` kiểm tra riêng 48 bài tập, gửi trùng, lịch sử theo tài khoản và quay lại phiên bản trước.

### Cần kiểm tra trên thiết bị và với người mới

Chạy cùng tài khoản trên MacBook và iPad thật qua HTTPS. Tập một nửa bài 07 trên Mac, chờ đồng bộ rồi tiếp tục ở iPad. Kiểm tra cáp USB và pedal trên YDP-105. Quan sát người mới tự đi qua bài 01, 07 và 24. Ghi lại từ khó hiểu, thao tác cần nhắc và những lần phải mở lại ví dụ. Chưa có kết quả quan sát người học thật.

Giai đoạn tiếp theo là [Phase 05 · Thư viện](05-thu-vien.md).
