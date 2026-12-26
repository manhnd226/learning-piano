# 09 · Gia sư piano tương tác

[Master Plan](README.md) · Điểm xuất phát `75d15b7` sau [rà soát production](kiem-tra-production.md). Giữ hướng dẫn 05–06 và quy trình bốn bước hiện tại.

## Hành trình và thứ tự triển khai

1. **Mở gia sư** · Trong Hướng dẫn, dùng Tabs của shadcn để chuyển giữa từng bước và tập với gia sư. Hiển thị bài, bài tập, mục tiêu, trạng thái mô phỏng hoặc MIDI và giải thích lượt thử không tính điểm. Phần tìm hiểu dùng mô phỏng. Bài tập dùng lại cổng người học đã kết nối.
2. **Quan sát và chỉ phím** · Dùng chung nốt đích, hình học và bàn phím với lượt thật. Tô dấu phím của bước hiện tại, tên nốt và tay. Chỉ ngón khi có hướng dẫn đã soạn. Với bài tự đánh giá, dùng hình và tiêu chí quan sát. Với pedal, hướng dẫn đủ nhấn, đạp, nhả phím và nhả pedal.
3. **Luyện từng cụm** · Tập không áp lực thời gian, kiểm tra nhấn và nhả, hợp âm không phụ thuộc thứ tự. Nghe mẫu theo thời gian gốc gồm cả khoảng nghỉ và giữ phím, làm nổi vị trí đang phát. Cho nghe chậm và tách hai nhóm nốt quanh chỗ vấp. Sau hai lỗi hoặc 12 giây chờ, đề xuất trợ giúp. Không tự đổi tốc độ bài chính.
4. **Giọng nói** · Tái sử dụng hướng dẫn đọc tại máy và Live có đồng ý riêng. Server xác thực bài đang mở, dựng ngữ cảnh từ dữ liệu giáo trình cùng vị trí và số lỗi khi mở phiên. Không gửi mảng MIDI, bản nhạc riêng hay lịch sử tài khoản. Chỉ áp dụng lệnh tiếng Việt trong danh sách cho phép sau xác nhận. Không cho mô hình điều khiển DOM tùy ý, tự chấm đỗ hoặc mở thiết bị.
5. **Kết thúc** · Dừng âm mẫu, mic, socket và listener khi đóng, đổi tab hoặc rời trang. Khi lỗi mạng, hết lượt, không có khóa hoặc không cấp mic, vẫn tập tại máy. Không thay đổi cấu trúc dữ liệu hoặc ghi lượt thử vào SQLite.
6. **Kiểm thử và bàn giao** · Kiểm tra quy tắc trên toàn giáo trình, nhấn sai, nhầm quãng, hợp âm, pedal, mẫu chậm, chia đoạn, không gửi dữ liệu thừa và lệnh sai. Dùng Chrome, WebKit, mic và Live mô phỏng. Đối chiếu 1366×768, 1024×768, 768×1024 và 390×844. Chạy check, build, smoke và test:learn. Ghi riêng thiết bị và Live thật chưa thử.

## Kết quả triển khai local · 26/12/2026

- 168 bài, 336 bài tập. 304 bài theo phím hoặc phách dùng lượt thử không giới hạn thời gian, 1 bài dùng chuỗi pedal và 31 bài có hướng dẫn tự quan sát. Trong 304 bài có 178 bài chứa ít nhất một nhóm nhiều nốt. Số ngón tô sáng theo từng nốt mới có ở bài 05, 06, 09 và 10. Không suy đoán ngón tay thực tế từ MIDI.
- Chỉ cách tập dùng viền trên chính điều khiển và vùng phím trong Sheet. Nghe mẫu 60 BPM hoặc 40 BPM. Chia nhỏ chọn hai nhóm nhấn liên tiếp. Với bài có dấu nghỉ hoặc nốt ngân, lượt thử tập cao độ, người học nghe mẫu để tập trường độ rồi quay lại lượt chính.
- Kiểm thử 41/41, Next.js build, smoke, phòng luyện và WebKit cảm ứng đạt. Thử trực tiếp trên trình duyệt bằng dữ liệu mô phỏng cho bài 06 khi chờ 12 giây và bài 09 khi sai hai lần. Xác nhận mic dừng khi áp dụng Nghe chậm, không ghi lượt thử. Luồng test:learn gồm nhập nhạc, học ngoại tuyến, sao lưu, phục hồi và đăng nhập lại đạt.
- Đối chiếu Chrome và WebKit ở bốn kích thước với các bài 02, 06, 09, 113. Kiểm tra giao diện khi thiếu khóa và phiên Live giả lập. Chưa thử phần cứng YDP-105, iPad thật, giọng đọc thực trên từng máy, tài khoản Gemini Live hoặc hạn mức Free Tier. Không triển khai VPS trong phase này.

## Nghiệm thu thủ công còn lại

1. Trên thiết bị thật, nhấn và nhả đúng cụm bài 05 và 06, thử đổi cổng hoặc rút cáp khi nghe mẫu. Đóng bảng và xác nhận bài chính không bị nhảy bước.
2. Thử một hợp âm thật và pedal. Đối chiếu lời hướng dẫn, vị trí phím và âm loa. Xác nhận không kẹt tiếng khi đổi tab.
3. Sau khi kiểm tra hạn mức Gemini, thử hội thoại tiếng Việt, từ chối một lệnh, xác nhận một lệnh khác và tắt mic. Ngắt mạng rồi tiếp tục tập tại máy. Không dùng kết quả mô phỏng thay bằng chứng thiết bị thật.
