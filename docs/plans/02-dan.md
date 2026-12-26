# 02 · Đàn tương tác và nhịp

[Master Plan](README.md) · Đầu vào là luồng MIDI ở [01](01-nen-tang.md) và [hợp đồng sự kiện](kien-truc.md).

## Trình tự

1. Chuẩn hóa Note On, Note Off, Note On có vận tốc 0, kênh và CC64. Phân biệt phím đang nhấn với âm còn ngân do pedal. Kiểm tra dữ liệu thực trước khi mô tả mức nửa pedal. Chỉ nghe cổng được chọn.
2. Vẽ 88 phím A0–C8, MIDI 21–108 trên Canvas 2D. Tách hình học phím khỏi trạng thái vẽ để tái dùng cho nốt rơi. Hỗ trợ chạm thử khi chưa cắm đàn và gắn nhãn nguồn mô phỏng.
3. Mặc định nghe loa đàn thật. Tiếng mẫu trên web chỉ phát khi yêu cầu và dùng âm sắc có quyền sử dụng. Không gửi MIDI ngược về đàn mặc định. Khởi tạo Web Audio sau thao tác người dùng.
4. Lập lịch metronome theo đồng hồ âm thanh, có đếm vào, trọng âm và đổi BPM. Cho gõ theo nhịp để ước lượng độ lệch cá nhân qua nhiều lần, lưu riêng từng thiết bị. Tách độ lệch do người chơi khỏi phép đo độ trễ phần mềm.
5. Khi mất kết nối, đổi tab hoặc khóa màn hình, dừng nhịp, giải phóng phím, giữ vị trí. Chỉ tiếp tục sau khi người học sẵn sàng.

## Nghiệm thu

- [ ] Unit test biên 21/108, Đô giữa 60, hợp âm, cùng nốt đánh liên tiếp, CC64, mất cổng và gắn lại.
- [ ] Đạp pedal, nhấn và nhả phím rồi nhả pedal cho đúng ba trạng thái. Không nghe hai nguồn âm khi chơi trên đàn.
- [ ] Ghi P50/P95 từ khi nhận sự kiện đến khung vẽ tiếp theo trên từng thiết bị. Mục tiêu ban đầu P95 dưới 35 ms khi dùng USB. Đo đường cầu nối riêng, không suy ra độ trễ vật lý từ phép đo này.
- [ ] Chạy 10 phút với metronome, kiểm tra không tăng dần độ lệch. Nếu máy yếu, giảm hiệu ứng trước khi giảm tần suất cập nhật phím.
