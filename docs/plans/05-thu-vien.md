# 05 · Thư viện và nhập bản phối

[Master Plan](README.md) · Đầu vào là bộ đọc bản phối [03](03-luyen-tap.md) và cơ chế lưu lượt [04](04-giao-trinh.md).

## Trình tự

1. Tách “Có sẵn” và “Của tôi”. Lọc theo độ khó, phong cách, kỹ thuật, thời lượng và lần tập gần nhất. Cho đánh dấu yêu thích, mở lại đoạn đang luyện và xem kỹ năng cần có.
2. Ghi nguồn, tác giả, bản phối, quyền sử dụng và bằng chứng cho từng bản tích hợp. Đưa bài gốc phong cách cinematic và bản nhạc công cộng đủ điều kiện vào kho. Với nhạc phim hiện đại, nhận file người dùng cung cấp có quyền sử dụng. Không lấy nhạc từ Internet hoặc tạo lại phần thiếu.
3. Nhận .mid, .midi, .musicxml và .xml đúng cấu trúc. Đề xuất hỗ trợ thêm .mxl sau kiểm tra giới hạn giải nén. Kiểm tra chữ ký tệp, kích thước, số sự kiện, thời gian phân tích, chặn tài nguyên XML ngoài và đường dẫn thoát thư mục. Lưu riêng ngoài thư mục public.
4. MIDI loại 0/1 dùng PPQ chuyển thành tick, nốt, tempo, pedal và track. Cho nghe thử, chọn phần piano, loại trống và gán tay. Tạo khuông ước lượng bằng lượng tử hóa trên bản sao, giữ thời điểm gốc để phát. Gắn nhãn và cho chỉnh mức chia nhịp. Không tự điền số ngón.
5. MusicXML ưu tiên giữ ô nhịp, bè, khóa, ký hiệu, dấu nối và số ngón có sẵn. Một khuông không luôn tương ứng một tay. Cho xem trước và chỉnh ánh xạ. Khi chỉ có một track chưa tách được, vẫn cho tập cả hai tay.
6. Kiểm tra trùng theo fingerprint. Hiện tên, độ dài, số ô, tay và cảnh báo trước khi xác nhận. Lưu nguyên bản, dữ liệu chuẩn, phiên bản parser và nguồn. Bỏ nhập phải dọn bản tạm.
7. Thử đi từ thư viện tới đoạn A–B, ghi kết quả và mở lại từ trang chủ. Khi chấm theo bản phối, giữ đúng phiên bản được dùng lúc tập.

## Nghiệm thu

- [ ] Thử MIDI một track, nhiều track, đổi tempo, thiếu nhả phím, MusicXML có bè và dấu lặp. Đối chiếu số nốt, nhịp đầu/cuối và chỗ chuyển tempo.
- [ ] File hỏng, quá giới hạn, loại chưa hỗ trợ hoặc trùng có thông báo và cách xử lý. Không tạo bản phối dở dang.
- [ ] Người chưa đăng nhập không tải được file. Không tự gửi bản phối sang Gemini.
- [ ] Kiểm tra toàn bộ bản tích hợp có nguồn. Phân biệt mục tiêu âm nhạc với tác phẩm đã có file chơi được. Không tính biến thể tốc độ là bài mới.
