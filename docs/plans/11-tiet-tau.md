# 11 · Chương Tiết tấu

[Master Plan](README.md) · Phần đầu tiên trong [đề xuất bổ sung của Phase 10](10-song-ngu-va-ra-soat.md#đề-xuất-bổ-sung). Thực hiện ngày 30/12/2026.

## Nội dung

20 bài, 40 bài tập, mã 169–188. Chương này đứng ngay sau Đọc khuông, trước Phối hợp hai tay, nên chỉ dùng tay phải và khóa Sol.

| Bài | Nội dung |
|---|---|
| 169–172 | Móc đơn, móc đơn liền bậc, dấu lặng đơn, vào ở phách yếu |
| 173–175 | Dấu nối trường độ, đen chấm dôi |
| 176–179 | Nhịp 3/4, nhịp 6/8 |
| 180–183 | Móc kép, móc đơn với hai móc kép, móc đơn chấm dôi, chấm dôi trong 6/8 |
| 184–187 | Đảo phách, chùm ba, đổi giữa hai và ba, bốn cách chia phách |
| 188 | Kiểm tra tổng hợp, câu sau ẩn chỉ phím |

- Bài tập 1 luyện hình tiết tấu trong năm ngón. Bài tập 2 áp dụng vào câu nhạc. 15 bài dùng đúng bè tay phải của một bài quen thuộc trong thư viện, kiểm thử đối chiếu từng nốt. 5 bài còn lại dùng câu nhạc soạn riêng.
- Mọi nốt có số ngón. Có bốn bài tập dùng nốt cao hơn C5 nên hiện bàn phím 88 phím.
- Có đủ tiếng Việt và tiếng Anh.

## Cách hoạt động

- `Exercise.meter` ghi số chỉ nhịp, độ dài giữa hai tiếng gõ và số tiếng đếm vào. Trong 6/8, mỗi tiếng gõ là một nốt đen chấm dôi. Không có trường này thì bài tập chạy như cũ, nên cách chấm của 168 bài trước không đổi.
- `Exercise.source` chứa tiết tấu dạng chữ. `src/lib/learn/meter.ts` đọc chuỗi này để dựng nốt cần chấm, cách đếm và khuông có gạch nối, chùm ba, dấu nối.
- Khoảng cho phép là 40% khoảng cách giữa hai nốt gần nhất, tối đa 150 ms và tối thiểu 70 ms. Nốt trước khoảng lặng không được giữ quá 260 ms.
- Âm mẫu của chương này có tiếng gõ nhẹ đi kèm.
- Bản giáo trình 9 gồm 188 bài. Production giữ bản mặc định. Đặt `COURSE_RELEASE=9` để mở. Người đã học quá bài 44 giữ nguyên tiến độ và được gợi ý chương này như phần bổ sung.

## Kiểm thử

Chạy ngày 30/12/2026 bằng Chromium và MIDI mô phỏng: `pnpm check` 66/66, `pnpm build`, `pnpm smoke`, `pnpm test:practice`, `pnpm test:english`, `pnpm test:clock` 10 phút và `test:learn` (phần WebKit cũng dùng Chromium). Kiểm thử chơi đúng cả 40 bài tập ở ba tốc độ, chơi sai theo các lỗi điển hình và đối chiếu khuông với nốt được chấm.

## Giới hạn

- Ứng dụng không phân biệt được chấm dôi hơi lệch với chùm ba. Hai hình chỉ cách nhau khoảng 1/12 phách, nhỏ hơn sai số của người mới.
- Tay trái, bè đệm và nhịp lấy đà chưa có trong chương này.
- Tiết tấu, số ngón và lời giảng do ứng dụng soạn. Cần giáo viên piano duyệt và thử trên YDP-105 trước khi mở trên production.
