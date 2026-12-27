# 09 · Gia sư piano tương tác

[Master Plan](README.md) · Điểm xuất phát `75d15b7` sau [rà soát production](kiem-tra-production.md). Giữ hướng dẫn 05–06 và quy trình bốn bước hiện tại.

## Hành trình và thứ tự triển khai

1. **Mở gia sư** · Trong Hướng dẫn, dùng Tabs của shadcn để chuyển giữa từng bước và tập với gia sư. Hiển thị bài, bài tập, mục tiêu, trạng thái mô phỏng hoặc MIDI và giải thích lượt thử không tính điểm. Phần tìm hiểu dùng mô phỏng. Bài tập dùng lại cổng người học đã kết nối.
2. **Quan sát và chỉ phím** · Dùng chung nốt đích, hình học và bàn phím với lượt thật. Tô dấu phím của bước hiện tại, tên nốt và tay. Chỉ ngón khi có hướng dẫn đã soạn. Với bài tự đánh giá, dùng hình và tiêu chí quan sát. Với pedal, hướng dẫn đủ nhấn, đạp, nhả phím và nhả pedal.
3. **Luyện từng cụm** · Tập không áp lực thời gian, kiểm tra nhấn và nhả, hợp âm không phụ thuộc thứ tự. Nghe mẫu theo thời gian gốc gồm cả khoảng nghỉ và giữ phím, làm nổi vị trí đang phát. Cho nghe chậm và tách hai nhóm nốt quanh chỗ vấp. Sau hai lỗi hoặc 12 giây chờ, đề xuất trợ giúp. Không tự đổi tốc độ bài chính.
4. **Giọng nói** · Tái sử dụng hướng dẫn đọc tại máy và Live có đồng ý riêng. Server xác thực bài đang mở, dựng ngữ cảnh từ dữ liệu giáo trình cùng vị trí và số lỗi khi mở phiên, rồi gửi trạng thái đã chấm sau mỗi bước. Không gửi mảng MIDI, bản nhạc riêng hay lịch sử tài khoản. Gemini chỉ gọi được công cụ trong danh sách cho phép. Chỉ phím, chỉ nút và nghe mẫu chạy ngay. Chia nhỏ và tập lại cần người học đồng ý. Không cho mô hình điều khiển DOM tùy ý, tự chấm đỗ hoặc mở thiết bị.
5. **Kết thúc** · Dừng âm mẫu, mic, socket và listener khi đóng, đổi tab hoặc rời trang. Khi lỗi mạng, hết lượt, không có khóa hoặc không cấp mic, vẫn tập tại máy. Không thay đổi cấu trúc dữ liệu hoặc ghi lượt thử vào SQLite.
6. **Kiểm thử và bàn giao** · Kiểm tra quy tắc trên toàn giáo trình, nhấn sai, nhầm quãng, hợp âm, pedal, mẫu chậm, chia đoạn, không gửi dữ liệu thừa và lệnh sai. Dùng Chrome, WebKit, mic và Live mô phỏng. Đối chiếu 1366×768, 1024×768, 768×1024 và 390×844. Chạy check, build, smoke và test:learn. Ghi riêng thiết bị và Live thật chưa thử.

## Kết quả triển khai local · 26/12/2026

- 168 bài, 336 bài tập. 304 bài theo phím hoặc phách dùng lượt thử không giới hạn thời gian, 1 bài dùng chuỗi pedal và 31 bài có hướng dẫn tự quan sát. Trong 304 bài có 178 bài chứa ít nhất một nhóm nhiều nốt. Số ngón tô sáng theo từng nốt mới có ở bài 05, 06, 09 và 10. Không suy đoán ngón tay thực tế từ MIDI.
- Chỉ cách tập dùng viền trên chính điều khiển và vùng phím trong Sheet. Nghe mẫu 60 BPM hoặc 40 BPM. Chia nhỏ chọn hai nhóm nhấn liên tiếp. Với bài có dấu nghỉ hoặc nốt ngân, lượt thử tập cao độ, người học nghe mẫu để tập trường độ rồi quay lại lượt chính.
- Kiểm thử 41/41, Next.js build, smoke, phòng luyện và WebKit cảm ứng đạt. Thử trực tiếp trên trình duyệt bằng dữ liệu mô phỏng cho bài 06 khi chờ 12 giây và bài 09 khi sai hai lần. Xác nhận mic dừng khi áp dụng Nghe chậm, không ghi lượt thử. Luồng test:learn gồm nhập nhạc, học ngoại tuyến, sao lưu, phục hồi và đăng nhập lại đạt.
- Đối chiếu Chrome và WebKit ở bốn kích thước với các bài 02, 06, 09, 113. Kiểm tra giao diện khi thiếu khóa và phiên Live giả lập. Chưa thử phần cứng YDP-105, iPad thật, giọng đọc thực trên từng máy, tài khoản Gemini Live hoặc hạn mức Free Tier. Không triển khai VPS trong phase này.

## Live dẫn học · bổ sung 26/12/2026

- Nút **Hướng dẫn cùng Live** mở phiên `gemini-4-live`. Gemini mở lời, làm nổi phím hoặc nút, phát mẫu và đề nghị chia nhỏ. Ứng dụng vẫn chấm phím. Bài tự quan sát chỉ hỏi đáp, bài pedal không có âm mẫu.
- Các lần gõ trong 900 ms được gộp thành một trạng thái. Ngừng gửi tiếng mic khi phát mẫu, khi phím còn giữ và 600 ms sau đó để tiếng đàn không ngắt lời Gemini. Người học có thể tự tạm ngưng gửi mic.
- Nâng giới hạn nội bộ lên 10 phút mỗi phiên và 100 phiên trong 24 giờ, áp dụng cả trang Gia sư và phòng luyện.
- Đã chạy với Live và mic mô phỏng ở 1366×768, 1024×768, 768×1024, 390×844. Chưa thử luồng dẫn học này với Gemini thật. Cần xác nhận khi nói qua mic, hạn mức token mỗi phút ở phiên dài và tiếng đàn thật lọt vào mic.

## Trợ lý nổi · bổ sung 26/12/2026

- Nút **Hỏi AI** nằm trong layout chung nên phiên Live giữ nguyên khi chuyển trang. Ẩn ở trang đăng nhập. Khi một Sheet mở, nút nằm dưới lớp phủ. Mở phiên Live khác sẽ kết thúc phiên trước.
- Công cụ `look_at_screen` lấy mô tả do máy chủ dựng cùng tối đa 60 tên nút đang hiện. `point_at` chỉ làm nổi nút trong danh sách vừa gửi, không bấm thay.
- Khuông nhạc gửi dưới dạng chữ, tối đa 12 ô và khoảng 300 nốt. Bản nhạc cá nhân cần bật quyền riêng cho từng bản. Tên bản nhạc cá nhân có `data-private` nên không nằm trong danh sách nút.
- Vị trí được đọc tại lúc Gemini gọi `look_at_screen`: nốt đang chờ hoặc nốt kế tiếp, tay, ngón, phím vừa bấm nhầm, phím đang giữ và phản hồi trên màn hình. Không dùng chia sẻ màn hình vì dữ liệu nốt chính xác và nhanh hơn ảnh. Chờ đúng nốt và bài tập theo phím vẫn nhận tiếng mic, chỉ ngừng khi đang giữ phím.
- Đã thử bằng Live mô phỏng trên Chrome ở bốn kích thước. Một phiên `gemini-4-live` thật bằng câu hỏi chữ đã mở được với công cụ khai báo trong token, gọi `look_at_screen` sau khoảng 0,4 giây, chỉ đúng nút Tùy chỉnh và đọc đúng nốt ô 2 bài Bình minh bằng tiếng Việt. Phiên thứ hai hỏi khi đang vướng, Gemini nêu đúng phím bấm nhầm, nốt, tay và ngón cần dùng. Chưa thử nói qua mic và tiếng đàn thật.

## Bớt thao tác lặp · bổ sung 26/12/2026

- Đồng ý gửi dữ liệu một lần cho mỗi tài khoản trên trình duyệt. Sau đó **Hỏi AI** và **Hướng dẫn cùng Live** bật mic ngay. Rút lại trong tab Chat. Trợ lý nổi chờ người học hỏi, không chào và không tự giới thiệu.
- MIDI trước đây nằm trong từng trang nên mất khi chuyển bài. Nay giữ ở layout chung. Lưu mục tiêu và nhập nhạc cũng chuyển trang trong ứng dụng. Khi tải lại trang, ứng dụng tự nối lại cổng đã chọn nếu trình duyệt còn giữ quyền MIDI. Trình duyệt không cho kiểm tra quyền thì vẫn cần chọn **Kết nối đàn**.
- Đã thử bằng MIDI mô phỏng qua nhiều bài. Chưa xác nhận trên YDP-105.

## Bàn tay động · bổ sung 26/12/2026

- Phần Tìm hiểu và Xem lại ví dụ của bài 09, 10, 21, 53–56 và 69–72 có hoạt hình bàn tay. Dữ liệu động tác nằm trong `src/lib/learn/hands.ts`, hình vẽ trong `src/components/learn/hands.tsx`. Không đổi nốt, mã hoặc phiên bản giáo trình.
- Kiểm thử đối chiếu nốt mà bàn tay nhấn với bài tập, trừ bài 53 và 54 có thêm ví dụ dời một quãng tám. Số ngón do ứng dụng soạn, chưa được giáo viên piano duyệt.
- Chưa có góc nhìn ngang cho độ cong ngón và cổ tay. Phòng luyện chưa báo trước lúc dời tay vì thư viện còn thiếu số ngón.

## Xem lại các bước · bổ sung 27/12/2026

- Trong bài học, phím ← → hoặc bấm tên bước để đi giữa Tìm hiểu, Bài tập 1, Bài tập 2 và Kết quả. Chỉ mở bước đã tới, cần đạt bài tập để mở bước sau. Từ Tìm hiểu của bài mới, → tương đương **Vào bài tập**.
- Xem lại không ghi lượt và không đổi tiến độ đã lưu. **Học lại** vẫn bắt đầu lượt mới như trước.
- `pnpm test:learn` kiểm tra khóa khi đang chơi, focus trên đàn mô phỏng, bảng Hướng dẫn đang mở và tải lại trang. Chưa thử trên iPad thật.

## Nghiệm thu thủ công còn lại

1. Trên thiết bị thật, nhấn và nhả đúng cụm bài 05 và 06, thử đổi cổng hoặc rút cáp khi nghe mẫu. Đóng bảng và xác nhận bài chính không bị nhảy bước.
2. Thử một hợp âm thật và pedal. Đối chiếu lời hướng dẫn, vị trí phím và âm loa. Xác nhận không kẹt tiếng khi đổi tab.
3. Nhờ giáo viên piano xem 11 bài có bàn tay động, nhất là động tác luồn và vắt ngón ở bài 69–72.
4. Sau khi kiểm tra hạn mức Gemini, thử hội thoại tiếng Việt, để Gemini chỉ phím và phát mẫu, bỏ qua một đề nghị, đồng ý một đề nghị khác và tắt mic. Ngắt mạng rồi tiếp tục tập tại máy. Không dùng kết quả mô phỏng thay bằng chứng thiết bị thật.
