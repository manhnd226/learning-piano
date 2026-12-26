# 02 · Đàn tương tác và nhịp

[Master Plan](README.md) · Đầu vào là luồng MIDI ở [01](01-nen-tang.md) và [hợp đồng sự kiện](kien-truc.md).

## Trình tự

1. Chuẩn hóa Note On, Note Off, Note On có vận tốc 0, kênh và CC64. Phân biệt phím đang nhấn với âm còn ngân do pedal. Kiểm tra dữ liệu thực trước khi mô tả mức nửa pedal. Chỉ nghe cổng được chọn.
2. Vẽ 88 phím A0–C8, MIDI 21–108 trên Canvas 2D. Tách hình học phím khỏi trạng thái vẽ để tái dùng cho nốt rơi. Hỗ trợ chạm thử khi chưa cắm đàn và gắn nhãn nguồn mô phỏng.
3. Mặc định nghe loa đàn thật. Tiếng mẫu trên web chỉ phát khi yêu cầu và dùng âm sắc có quyền sử dụng. Không gửi MIDI ngược về đàn mặc định. Khởi tạo Web Audio sau thao tác người dùng.
4. Lập lịch metronome theo đồng hồ âm thanh, có đếm vào, trọng âm và đổi BPM. Cho gõ theo nhịp để ước lượng độ lệch cá nhân qua nhiều lần, lưu riêng từng thiết bị. Tách độ lệch do người chơi khỏi phép đo độ trễ phần mềm.
5. Khi mất kết nối, đổi tab hoặc khóa màn hình, dừng nhịp, giải phóng phím, giữ vị trí. Chỉ tiếp tục sau khi người học sẵn sàng.

## Nghiệm thu

- [x] Unit test biên 21/108, Đô giữa 60, hợp âm, cùng nốt đánh liên tiếp, CC64, mất cổng và gắn lại.
- [ ] Đạp pedal, nhấn và nhả phím rồi nhả pedal cho đúng ba trạng thái. Không nghe hai nguồn âm khi chơi trên đàn.
- [ ] Ghi P50/P95 từ khi nhận sự kiện đến khung vẽ tiếp theo trên từng thiết bị. Mục tiêu ban đầu P95 dưới 35 ms khi dùng USB. Đo đường cầu nối riêng, không suy ra độ trễ vật lý từ phép đo này.
- [x] Chạy 10 phút với metronome, kiểm tra không tăng dần độ lệch. Nếu máy yếu, giảm hiệu ứng trước khi giảm tần suất cập nhật phím.

## Bàn giao Phase 02 · 26/12/2026

Checkpoint trước khi làm là `45240e7`. Phòng **Chơi tự do** và **Thiết lập** dùng chung cổng tại `/setup`. Đổi chế độ tắt tiếng đàn trên web, nhả phím và dừng nhịp. Vị trí nhịp và BPM được giữ trong phiên. Xem [hướng dẫn thao tác](../../README.md#chơi-tự-do).

### Phần có thể dùng lại

- `src/lib/midi.ts` chuẩn hóa nguồn, thứ tự, mốc thời gian, kênh và dữ liệu. Các nốt cùng cao độ khác kênh được nhả độc lập. CC64 từ 64 trở lên là đạp. Chưa xác nhận nửa pedal.
- `src/lib/music/geometry.ts` mô tả phím theo đơn vị chiều rộng phím trắng. Vị trí nốt rơi ở phase sau có thể lấy tâm phím theo tỉ lệ (x + width / 2) / whites. Dùng chung dữ liệu cho vẽ Canvas và vùng chạm.
- `src/lib/music/clock.ts` lên lịch bằng AudioContext. Phách đếm vào có chỉ số âm. Phách số 0 là đầu ô 1. Khi dừng, bỏ các tiếng chưa phát và lưu chỉ số để tiếp tục.
- `src/lib/music/sound.ts` cung cấp âm sắc tổng hợp khi người học bật tiếng web. Không gửi tín hiệu ra MIDI. Tiếng metronome hoạt động riêng.
- `src/lib/music/calibration.ts` lấy trung vị 8 phách và lưu trong trình duyệt theo cổng. Dấu dương là gõ muộn. Khi chấm nhịp sau này, cần kiểm tra tác động của hiệu chỉnh với đàn thật trước khi áp dụng.

### Bằng chứng kiểm thử local

`pnpm check` đạt 10 bài kiểm thử, kiểm tra kiểu, lint và kiểm tra DESIGN.md. `pnpm build` đạt. `pnpm smoke` kiểm tra Chrome, chọn cổng, mô phỏng đạp và nhả pedal, trạng thái ngân, phát tiếng web theo yêu cầu, hiệu chỉnh 8 phách, dừng khi ẩn trang và rút cáp, kết nối lại. `pnpm test:touch` kiểm tra WebKit mô phỏng cảm ứng trên màn hình dọc và ngang, phóng to, chuyển sang 3/4 và nhả phím.

Độ trễ từ khi xử lý MIDI tới callback khung hình sau cập nhật Canvas. Mỗi kích thước dùng 40 sự kiện mô phỏng trong Chrome trên cùng một máy. Số đo thay đổi theo tải máy.

| Khung nhìn | P50 | P95 |
|---|---:|---:|
| 1366 × 768 | 16,6 ms | 17,4 ms |
| 1024 × 768 | 16,9 ms | 18,1 ms |
| 768 × 1024 | 16,9 ms | 17,7 ms |
| 390 × 844 | 16,8 ms | 17,5 ms |

**Thử dài 10 phút** bằng `pnpm test:clock` trong Chrome tắt tiếng ở 81 BPM. Đủ 811 mốc từ phách 0 đến phách 810. Sai lệch tích lũy của lịch Web Audio dưới 0,001 ms sau 600 giây. Callback JavaScript nhận phách trễ tối đa 21,34 ms so với thời điểm đã lên lịch. Đây là hai phép đo khác nhau. Chưa đo âm phát ra loa.

### Nghiệm thu còn lại trên thiết bị

- Kiểm tra trực tiếp YDP-105 trên Mac, Windows và iPad. Ghi cổng, phiên bản trình duyệt, cáp và đường kết nối. Tải báo cáo trước khi tháo cáp. So sánh P95 với mục tiêu USB dưới 35 ms. Đo riêng cầu nối nếu phải dùng.
- Nghe loa đàn khi tắt tiếng web. Thử cùng cao độ nhiều lần khi đạp và nhả pedal. Khóa màn hình, mở lại và xác nhận không tự phát nhịp. Xác minh âm ra loa và độ lệch thực tế. Mô phỏng không xác nhận các tiêu chí phần cứng.
