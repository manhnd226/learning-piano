# 10 · Song ngữ và rà soát giáo trình

[Master Plan](README.md) · Thực hiện ngày 30/12/2026 sau [Phase 09](09-gia-su-tuong-tac.md). Phần rà soát chỉ đánh giá, chưa thay đổi bài học.

## Tiếng Anh

- Câu gốc viết bằng tiếng Việt. `src/lib/i18n/translate.ts` tra câu đó trong ba bảng: `en.ts` cho giao diện, `en-course.ts` cho giáo trình và `en-library.ts` cho thư viện. Khóa có `{0}` dịch câu chứa giá trị, phần bên trong cũng được dịch.
- Trạng thái, kế hoạch trong SQLite và lỗi từ API vẫn là tiếng Việt, chỉ dịch lúc hiển thị. Đổi ngôn ngữ không sửa dữ liệu, mã bài hay phiên bản.
- Lựa chọn nằm trong cookie `aria.locale`, riêng cho từng trình duyệt. Không có cookie thì dùng tiếng Việt.
- Gemini nhận thêm yêu cầu trả lời bằng tiếng Anh. Giọng đọc tại máy chọn giọng theo ngôn ngữ. Lệnh gia sư nhận cả hai ngôn ngữ, ví dụ `loop bars 2 to 4`.
- Tên bản nhạc, phong cách và kỹ thuật người học tự nhập không có bản dịch. Nhật ký máy chủ và công cụ vận hành vẫn bằng tiếng Việt.
- `tests/i18n.test.ts` báo lỗi nếu thiếu bản dịch của bài học, bản nhạc, câu hướng dẫn hoặc chuỗi trên giao diện. `pnpm test:english` duyệt các trang trên trình duyệt.

Đã chạy ngày 30/12/2026 bằng Chromium: `pnpm check` 59/59, `pnpm build`, `pnpm smoke`, `pnpm test:practice`, `pnpm test:english` và `test:learn`. Trong `test:learn`, phần dành cho WebKit cũng chạy bằng Chromium vì máy thử không có WebKit. Chưa thử Safari, iPad hoặc YDP-105.

Chưa thử Gemini thật bằng tiếng Anh. Chưa có người bản ngữ hoặc giáo viên piano duyệt thuật ngữ tiếng Anh.

## Kết luận rà soát

**Giáo trình chưa đủ để đưa người mới tới mức đánh đàn tốt.** Phần nhập môn dùng được và giải thích kỹ. Sau khoảng bài 50, chủ đề nâng cao dần nhưng độ khó của bài tập gần như đứng yên. Người học xong 168 bài nhiều khả năng ở cuối trình độ nhập môn. Đây là đánh giá từ dữ liệu bài học, chưa có giáo viên hoặc người học thật xác nhận.

### Phần đã tốt

- Bài 01–24 đi từ tư thế, số ngón, mốc phím, phách, dấu nghỉ tới ghép hai câu. Mỗi bài có mục tiêu, ví dụ, lỗi thường gặp và cách sửa.
- Đọc hai khóa, thăng giáng, hợp âm ba, thế đảo, câu nhạc, pedal, voicing, thị tấu và cách luyện đều được giới thiệu theo thứ tự hợp lý.
- Có gia sư, luyện chậm, lặp đoạn, lịch ôn và 29 bài quen thuộc trong thư viện.

### Những chỗ còn thiếu

| Mức | Khoảng trống | Bằng chứng trong dữ liệu |
|---|---|---|
| Cao | Tiết tấu dừng ở nốt đen và nốt trắng | Bài luyện kỹ thuật 25–168 chỉ có nốt dài một hoặc hai phách, không nốt nào rơi giữa phách. Không có bài dạy móc đơn, móc kép, chấm dôi, chùm ba, dấu nối, đảo phách, nhịp 3/4 hay 6/8. 14 bài áp dụng có nốt nhanh nhưng mỗi nốt được đếm một tiếng riêng |
| Cao | Độ khó không tăng | Mỗi bài kỹ thuật từ 25 dài tối đa 8 phách, nằm trong C3–C5. Chương 8 dùng cùng chất liệu với chương 4. Tốc độ bài tập tối đa 80 BPM |
| Cao | Gần như chỉ có Đô trưởng | 32 bản của giáo trình không có phím đen nào và đều nhịp 4/4. Sol trưởng, Fa trưởng, La thứ mỗi giọng một hoặc hai câu bốn, năm nốt. Không có gam tay trái, gam hai tay, hóa biểu hay hợp âm bảy |
| Cao | Thiếu số ngón | Chỉ bài Bình minh có số ngón. 31 bản còn lại của giáo trình và 29 bản quen thuộc không có |
| Cao | Tác phẩm quá ngắn | 32 bản của giáo trình dài 4–8 ô. Bài tốt nghiệp 168 là bản 8 ô, nhanh nhất là nốt đen |
| Vừa | 29 bài quen thuộc không nằm trong lộ trình | Các bản này có 3/4, 6/8, chấm dôi, móc kép và phím đen, nhưng không bài học nào dẫn tới |
| Vừa | Biểu cảm chưa được chấm | Lực nhấn và pedal có trong MIDI nhưng bài 93–112 chỉ chấm nốt và nhịp, hoặc để tự đánh giá. Pedal chỉ được chấm ở bài 12 |
| Vừa | Hình tay thưa dần | 11 bài có hoạt hình bàn tay. Không có hình về cổ tay, staccato, quãng tám hay hợp âm |
| Vừa | Thiếu kỹ thuật trung cấp | Chưa có rải hợp âm nhiều quãng tám, bè đệm Alberti, chạy móc kép, láy, hai bè độc lập trong một tay và quãng tám liên tiếp |
| Vừa | Chưa có bài kiểm tra trình độ | Bài cuối chương dùng cùng dạng bài tập. Không có bài đầu vào cho người đã biết chơi |

Production mặc định chỉ mở 24 bài đầu theo `COURSE_RELEASE`. Người học trên tên miền thật chưa thấy bài 25–168 nếu chưa đổi cấu hình.

### Đề xuất bổ sung

Giữ mã và phiên bản cũ. Thêm nội dung bằng phiên bản giáo trình mới. Số bài là ước lượng để duyệt.

1. **Tiết tấu, khoảng 20 bài.** Đã làm tại [Phase 11](11-tiet-tau.md). Móc đơn, dấu nối, chấm dôi, 3/4, 6/8, móc kép, chùm ba và đảo phách. Cần mở rộng định dạng bài tập vì hiện mỗi ô chỉ là một phách. Nên làm trước vì các phần sau đều cần.
2. **Đưa 29 bài quen thuộc vào lộ trình.** Xếp theo độ khó, thêm số ngón và gắn mỗi bài với kỹ năng vừa học. Phần này tận dụng nội dung đã có.
3. **Gam và giọng, khoảng 24 bài.** Gam hai tay, hóa biểu, Sol, Rê, Fa, Si giáng trưởng cùng La, Mi, Rê thứ, hợp âm bảy át và vòng hòa âm.
4. **Chấm lực và pedal từ MIDI.** Đo tăng giảm lực, cân bằng hai tay và thời điểm đổi pedal cho chương 6 và 7.
5. **Trình độ trung cấp, khoảng 40 bài.** Rải hợp âm rộng, bè đệm, móc kép, quãng tám, láy và 6–8 tác phẩm trọn vẹn dài 32 ô trở lên.
6. **Mốc trình độ.** Bài đầu vào, bài thi cuối chương bằng bản chưa gặp và tiêu chí tốc độ rõ ràng.
7. **Giáo viên piano duyệt** số ngón, thứ tự bài và nghe thử trước khi mở bài 25 trở đi trên production.
