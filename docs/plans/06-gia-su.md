# 06 · Gia sư cá nhân, Gemini Chat và Live

[Master Plan](README.md) · Dùng kết quả [03](03-luyen-tap.md), kỹ năng [04](04-giao-trinh.md) và thư viện [05](05-thu-vien.md).

## Lộ trình thích ứng đề xuất

1. Bắt đầu bằng bài đầu tiên hoặc kỹ năng tự chọn. Cho chọn thời lượng. Mẫu 30 phút gồm 5 phút khởi động, 5 phút ôn, 10 phút kỹ thuật, 8 phút tác phẩm và 2 phút tổng kết.
2. Theo dõi riêng độ đúng nốt, thời điểm, trường độ và phối hợp. Chỉ so lượt cùng kỹ năng, điều kiện và khoảng tốc độ tương đương. Lượt nghe mẫu, gián đoạn hoặc thiếu dữ liệu không hạ mức thành thạo.
3. Thử quy tắc ban đầu với bài theo nhịp có ít nhất 8 nốt. Hai lượt liên tiếp đạt 90% nốt và trung vị sai lệch dưới 100 ms thì đề xuất tăng 5 BPM đến tốc độ đích. Dưới 70% hai lượt thì đề xuất giảm 10% và lặp đoạn khó nhất. Các ngưỡng cần hiệu chỉnh theo bài và kết quả thực tế.
4. Ưu tiên ôn đến hạn, một kỹ năng yếu và một đoạn nhạc yêu thích phù hợp. Thử các mốc 1, 3, 7, 14 ngày sau lần đạt. Khi chưa đạt, ôn lại vào buổi tiếp theo. Giải thích bằng số liệu và cho phép bỏ qua. Không ép học bù toàn bộ khi nghỉ dài.
5. Sau một lượt mới, cập nhật phần chưa học của kế hoạch. Giữ phần đã hoàn thành. Không dùng số liệu không đo được để kết luận về ngón hoặc cổ tay.

## Gemini miễn phí

- Kiểm tra [bảng giá](https://ai.google.dev/gemini-api/docs/pricing), [hạn mức](https://ai.google.dev/gemini-api/docs/rate-limits) và model trong dự án thật trước khi bật. Ứng viên cấu hình là gemini-3.5-flash-lite cho chat và gemini-live-1 cho thoại. Không phụ thuộc vào tên cố định.
- Dùng dự án Free Tier chưa bật thanh toán. Bật riêng từng tính năng sau khi xác nhận quyền truy cập. Đặt giới hạn phiên, thời gian và lượt gọi phía máy chủ. Khi không đủ điều kiện, báo lý do và dùng hướng dẫn tại máy. Không tự chuyển sang trả phí.
- Chat đi qua máy chủ. Chỉ gửi câu hỏi, mục tiêu và số liệu tóm tắt cần thiết. Nêu rõ điều khoản dữ liệu gói miễn phí trước lần dùng đầu. Không gửi email, file nhạc, khóa dịch vụ hoặc lịch sử đầy đủ.
- Live dùng [token ngắn hạn](https://ai.google.dev/gemini-api/docs/ephemeral-tokens) do máy chủ cấp khi model hỗ trợ. Nếu không hỗ trợ, thử kết nối qua máy chủ có xác thực. Không nhúng API key dài hạn vào trình duyệt.
- Chỉ bật mic sau thao tác rõ ràng. Giải thích mic có thể thu cả tiếng đàn. Hiển thị trạng thái thu, cho tắt ngay, dừng track khi thoát. Không lưu âm thanh mặc định. Thử nói tiếng Việt và nghe phản hồi trên cả ba thiết bị.
- Đề xuất lệnh giọng nói giới hạn trong đổi BPM, lặp ô, chọn tay và bật đếm nhịp. Kiểm tra tham số bằng mã trước khi áp dụng. Khi đang chơi, áp dụng ở mốc an toàn và hiển thị thay đổi. Nếu model không hỗ trợ, giữ nút thủ công.

## Nghiệm thu

- [x] Mô phỏng người mới, đúng nốt sai nhịp, luyện chờ nốt, tiến bộ và trở lại sau thời gian nghỉ. Mỗi gợi ý dẫn tới bài có thật và có lý do kiểm chứng được.
- [x] Thiếu key, lỗi 429, hết hạn token, từ chối mic và ngắt Live không làm dừng buổi học hay mất tiến độ.
- [x] Kiểm tra lệnh sai ô nhịp bị từ chối, tắt mic ngừng truyền, key không xuất hiện trong bundle hoặc log. Dùng dữ liệu thử để xác minh chính xác nội dung gửi đi.
- [ ] Xác minh thực tế chat và Live tiếng Việt ở Free Tier trước khi đánh dấu đạt. Ghi rõ model, ngày, thiết bị và giới hạn gặp phải.

## Bàn giao ngày 26/12/2026

- `/tutor` đã có kế hoạch 15, 30, 45 hoặc 60 phút. Người học tự đánh dấu hoàn thành hoặc bỏ qua. Hướng dẫn tại máy dùng nội dung giáo trình và số đo đã đồng bộ. Mỗi ngày lấy tối đa một bài ôn đến hạn. Đã kiểm tra quay lại sau 90 ngày, đổi trọng tâm và giữ mục hoàn thành.
- Kiểm thử tại máy đạt 34 ca, build Next.js, smoke, phòng luyện, WebKit cảm ứng, giáo trình và thư viện. Chrome kiểm tra giao diện ở 1366×768, 1024×768, 768×1024 và 390×844. Hai lượt mô phỏng đạt ở 60 BPM mở đúng phòng luyện ở 65 BPM.
- Thiếu khóa được kiểm tra trên localhost. Gemini, WebSocket và mic được mô phỏng khi thử 429, token hết hạn, từ chối quyền, mất kết nối và dừng truyền. Đã kiểm tra yêu cầu sai nguồn hoặc chưa đồng ý bị từ chối. Khóa giả không xuất hiện trong tài nguyên client hoặc log build và kiểm thử.
- Chưa nghiệm thu với dự án Gemini thật. Cần xác nhận quyền và hạn mức của từng model trong AI Studio, sau đó thử hỏi đáp tiếng Việt và hội thoại trên MacBook, Windows và iPad. Ứng viên là `gemini-3.5-flash-lite` và `gemini-live-1`. Chỉ dùng Live khi dịch vụ hỗ trợ token ngắn hạn. Khi không cấp được token, giao diện giữ hướng dẫn tại máy và lệnh thủ công. Chưa kiểm tra đàn thật hay triển khai VPS.
- Bước kế tiếp là [Phase 07](07-noi-dung.md). Giữ riêng điều kiện nghiệm thu Gemini thật khi chuyển giai đoạn.
