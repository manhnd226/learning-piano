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

- [ ] Bài có 10 nốt đích, 8 đúng và 2 thừa cho kết quả 8/12, hai nốt thiếu. Lặp lại cùng dữ liệu cho cùng kết quả.
- [ ] Test hợp âm đảo thứ tự, nốt nối không cần đánh lại, tạm dừng, lặp liên tiếp và thay đổi 50%–100% tốc độ.
- [ ] Chơi thử trên ba thiết bị. Mục tiêu lệch con trỏ so với nốt rơi dưới một khung hình ở tốc độ ổn định. Khi xoay iPad, nốt rơi vẫn khớp bàn phím.
- [ ] Mất MIDI dừng chấm và không tính phần còn lại thành lỗi. Nếu hỏng khuông, báo rõ và cho tập phần nốt đã xác minh.

Tham khảo [OpenSheetMusicDisplay](https://opensheetmusicdisplay.org/blog/blog-music-xml-introduction-comparison/).
