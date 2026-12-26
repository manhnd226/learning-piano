# 03 · Khuông nhạc, nốt rơi và chấm điểm

[Master Plan](README.md) · Dùng [bộ xử lý đàn](02-dan.md), một bài tập nguyên bản ngắn có hai tay và [hợp đồng bản phối](kien-truc.md).

## Trình tự

1. Thử OpenSheetMusicDisplay với MusicXML và SVG. Ánh xạ ký hiệu vào tick, xử lý hợp âm, dấu nối, dấu lặng, lấy đà, đổi tempo và lặp. Khi ký hiệu chưa hỗ trợ, thông báo phạm vi đọc được. Không phát sai âm thầm.
2. Dùng một đồng hồ phát cho con trỏ, nốt rơi và âm mẫu. Khoảng cách tới phím phụ thuộc thời gian còn lại. Đổi tốc độ giữ nguyên tick. Khi lặp A–B tính từ đầu A tới hết B, cắt âm và đặt lại bộ ghép nốt.
3. Đề xuất bốn chế độ. Nghe mẫu không chấm. Chờ đúng nốt chỉ tiến khi đủ nhóm nốt và bỏ điểm thời gian. Theo nhịp giữ dòng phát, báo lỗi ngay. Biểu diễn ẩn gợi ý và tổng kết sau cùng.
4. Hỗ trợ tập tay trái, phải hoặc cả hai nếu có dữ liệu. Khi chọn một tay, tách phần đệm khỏi tín hiệu dùng để chấm. Đánh dấu khi chưa phân được tay.
5. Lưu đoạn, BPM, lớp gợi ý và kết quả từng lượt. Trả về ô nhịp cần tập nhất kèm nút thử lại.

## Quy tắc tính điểm đề xuất

- Đổi sự kiện sang thời gian bài sau hiệu chỉnh. Ghép cùng cao độ với nốt chưa ghép gần nhất trong cửa sổ. Mỗi lần nhấn chỉ dùng một lần. Với hợp âm, xét cả nhóm thay vì thứ tự ngón.
- Khởi điểm thử cửa sổ ±150 ms cho người mới, thu hẹp theo khoảng cách hai nốt cùng cao độ ở đoạn nhanh. Ghi độ lệch sớm/muộn riêng. Hết cửa sổ mới đánh dấu thiếu. Phím ngoài mục tiêu ghi thừa.
- Độ chính xác = số ghép đúng chia cho tổng số nốt đích và nốt thừa. Hiển thị thêm trung vị độ lệch tuyệt đối và số nốt bỏ lỡ. Nếu không có nốt đích thì không tính điểm.
- Chấm độ dài theo lúc nhả phím, tách pedal. Chỉ đánh giá lực và pedal khi có mục tiêu đáng tin. MIDI không xác nhận ngón tay hoặc tư thế.

## Nghiệm thu

- [x] Bài có 10 nốt đích, 8 đúng và 2 thừa cho kết quả 8/12, hai nốt thiếu. Lặp lại cùng dữ liệu cho cùng kết quả.
- [x] Test hợp âm đảo thứ tự, nốt nối không cần đánh lại, tạm dừng, lặp liên tiếp và thay đổi 50%–100% tốc độ.
- [ ] Chơi thử trên ba thiết bị. Mục tiêu lệch con trỏ so với nốt rơi dưới một khung hình ở tốc độ ổn định. Khi xoay iPad, nốt rơi vẫn khớp bàn phím.
- [x] Với MIDI mô phỏng, mất MIDI dừng chấm và không tính phần còn lại thành lỗi. Nếu hỏng khuông, báo rõ và cho tập phần nốt đã xác minh.

Tham khảo [OpenSheetMusicDisplay](https://opensheetmusicdisplay.org/blog/blog-music-xml-introduction-comparison/).

## Bàn giao ngày 26/12/2026

Từ mốc Phase 02 `24c4bb7`, mở tab **Luyện tập** hoặc `/practice/binh-minh`. Bài nguyên bản Bình minh gồm bốn ô 4/4, 13 nốt phải, 5 nốt trái và một hợp âm ở cuối. Mặc định tập tay phải ở chế độ Chờ đúng nốt với phần đệm tay trái. Xem [cách tập](../../README.md#tập-bài-bình-minh).

- [Bản phối](../../src/lib/practice/score.ts) biên dịch dữ liệu nội bộ ở 480 tick mỗi phách đen thành MusicXML và nốt đích. Kết xuất SVG bằng OpenSheetMusicDisplay. Đoạn lặp viết ra theo lượt. Ký hiệu hiện hỗ trợ gồm các nốt tự nhiên từ móc đơn đến tròn, dấu lặng, hợp âm, dấu nối hai nốt, lấy đà và thay tempo đầu ô. Bài tập này đã phân tay. Bộ biên dịch từ chối dữ liệu vượt phạm vi. Nhập tệp tùy ý thuộc Phase 05.
- [Trình phát](../../src/lib/practice/player.ts) dùng thời gian Web Audio, vẽ con trỏ và nốt rơi trong cùng lượt cập nhật. Chờ đúng nốt tiến theo nhóm, không đo thời gian. Chờ nốt theo nhịp (mã `flow`, bổ sung 26/12/2026) chạy đồng hồ đến nốt chưa nhấn rồi đứng yên, nhấn đúng thì chạy tiếp từ đó. Phần đệm vào cùng nốt của người học. Nhấn đúng phím nhưng sớm hơn 150 ms thì được nhắc chờ, không tính lỗi. Không chấm nhịp và độ dài. Nghe mẫu phát cả hai tay, không lưu điểm. Theo nhịp và Biểu diễn có hai tiếng đếm. Bản phối cố định ở 80 BPM, có thể giảm đến 40 BPM.
- [Bộ chấm](../../src/lib/practice/engine.ts) trừ hiệu chỉnh theo nguồn phím. Lỗi cao độ gồm nốt thiếu và nốt thừa. Độ lệch thời điểm và độ dài tính riêng, chỉ dùng sự kiện nhả phím có thể ghép. Không chấm lực, pedal, ngón hoặc tư thế. Khi mất cổng, giữ vị trí và chờ kết nối lại cùng nguồn. Đổi nguồn cần bắt đầu lượt mới.
- [API lượt tập](../../src/app/api/attempts/route.ts) chỉ nhận chủ tài khoản. Migration `0001_practice.sql` lưu kết quả và thiết lập đã kiểm tra cho bản phối phiên bản 1. Gửi lại cùng mã và nội dung không tạo bản sao. Cùng mã khác nội dung trả 409. Trình duyệt giữ thiết lập gần nhất theo tài khoản và lưu lượt chờ trong IndexedDB. Tự gửi lại khi có mạng hoặc mở phòng. Không lưu luồng MIDI thô.
- `pnpm test:practice` và `PRACTICE_BROWSER=webkit pnpm test:practice` kiểm tra bố cục, dòng phát, bốn chế độ, mất MIDI giả lập, hiển thị dự phòng, mất mạng và lặp. Ghi lượt được mô phỏng trong trình duyệt. Kiểm thử riêng bằng SQLite trong bộ nhớ cho xác thực nội dung và chống ghi trùng.
- Đã kiểm tra ở 1366×768, 1024×768, 768×1024 và 390×844. So sánh vị trí con trỏ và nốt rơi khi tạm dừng giữa hai phách đầu với ngưỡng 16,67 ms. Đây là phép đo vị trí DOM. Còn phải đo liên tục trên màn hình thật và kiểm tra cổng USB, loa, pedal trên YDP-105 với MacBook, Windows và iPad.

Bước tiếp theo trong kế hoạch là [Phase 04 · 24 bài đầu tiên](04-giao-trinh.md).
