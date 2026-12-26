# 08 · Kiểm thử, triển khai VPS và phục hồi

[Master Plan](README.md) · Dùng mục cấu hình từ [01](01-nen-tang.md). Chỉ nghiệm thu bản đầy đủ sau khi đối chiếu kết quả cả bảy phase trước.

## Docker Compose và Nginx Proxy Manager

1. Kiểm tra VPS, DNS tên miền thật, dung lượng đĩa, mạng npm_network và alias chưa trùng. Tạo image nhiều giai đoạn, chạy bằng user không đặc quyền. Ghi phiên bản image bất biến để có thể quay lui.
2. Dùng [mạng ngoài Compose](https://docs.docker.com/compose/how-tos/networking/#use-an-existing-external-network) tên npm_network. NPM chuyển tiếp tới alias learning-piano cổng 3000 trong mạng Docker. Không xuất bản thêm cổng ra host. Nếu có dịch vụ cầu nối, cấu hình riêng đường WebSocket và kiểm tra xác thực khi mở kết nối.
3. Cấu hình proxy host, chứng chỉ TLS, ép HTTPS, WebSocket, giới hạn upload khớp ứng dụng và thời gian chờ phù hợp cho Live. Xác minh host và giao thức chuyển tiếp, URL callback OAuth và quyền mic/MIDI trên tên miền thật.
4. Dự kiến cần BETTER_AUTH_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ALLOWED_EMAIL, BETTER_AUTH_SECRET, DATABASE_PATH, UPLOAD_DIR, GEMINI_API_KEY và hai tên model. Ánh xạ tên theo thư viện đã chọn. Chỉ cung cấp mẫu trống. Tách môi trường thử khỏi thật, bảo vệ tệp bí mật và không ghi token vào log.
5. Một instance ghi SQLite trên đĩa cục bộ. Volume /data chứa DB và tệp nhập riêng. Kiểm tra quyền ghi, migration và dung lượng trước khi phục vụ. Healthcheck kiểm tra khả năng hoạt động, không lộ thông tin tài khoản và không gọi Gemini.
6. Trước phát hành, chạy migration trên bản sao, kiểm thử nâng cấp từ bản trước, sao lưu dữ liệu thật và ghi nhận phiên bản. Triển khai image đã kiểm thử. Chạy smoke test rồi theo dõi lỗi đăng nhập, lưu lượt, dung lượng và độ trễ.

## Ma trận kiểm thử

| Lớp | Ca bắt buộc | Bằng chứng |
|---|---|---|
| Unit | Tick và tempo, hợp âm, pedal, thời điểm, điều kiện ôn | Kết quả tự động với dữ liệu cố định |
| Tích hợp | Migration, quyền file, trùng lượt, nhập lỗi, hạn mức AI | DB tạm, dịch vụ giả lập và báo cáo |
| Trình duyệt | Đăng nhập, thiết lập, học, lặp đoạn, đổi tay, nhập, xem tiến độ | Playwright với MIDI giả, ảnh các kích thước ở tài liệu giao diện |
| Thiết bị thật | Mac, Windows, iPad với YDP-105, MIDI và Live cùng hoạt động | Phiên bản, đường USB/cầu nối, P50/P95, lỗi và ảnh đã che dữ liệu riêng |
| Vận hành | Restart, rớt Wi-Fi, hết phiên, mất AI, phục hồi backup | Nhật ký thử và số lượng bản ghi trước/sau |

Chạy thử một buổi 30 phút trên mỗi thiết bị. Mục tiêu 60 khung hình/giây trên máy tính, tối thiểu 30 trên iPad khi hiển thị hai lớp. Kiểm tra không kẹt nốt, không mất lượt, không lệch dần giữa âm và hình. Báo riêng kết quả trực tiếp và cầu nối.

## Sao lưu và quay lui

- Đề xuất sao lưu hằng ngày và trước migration, giữ 7 bản ngày cùng 4 bản tuần, mã hóa bản sao ở nơi lưu riêng do chủ máy chọn. Chưa thiết lập lịch trong giai đoạn lập kế hoạch.
- Tạm ngừng ghi trong lúc tạo ảnh chụp nhất quán bằng [SQLite Online Backup](https://www.sqlite.org/backup.html) và sao lưu tệp tương ứng. Ghi manifest phiên bản, số lượng và checksum. Không chỉ chép tệp DB đang chạy.
- Phục hồi vào volume thử tách biệt. Chạy integrity_check và foreign_key_check, so số bài, lượt học, tệp và mở lại một đoạn đã lưu. Ghi thời gian phục hồi thực tế.
- Nếu phát hành lỗi, dừng ghi và giữ bản hiện tại để đối chiếu. Trở lại image trước nếu schema tương thích. Nếu không, phục hồi bản đồng bộ sang volume mới, kiểm tra phần phát sinh sau backup trước khi chuyển lưu lượng.

## Điều kiện bàn giao

- [ ] Có kết quả các phase, danh sách vấn đề còn mở và xác nhận riêng cho iPad, Gemini Free Tier cùng model Live. Không đánh dấu đạt bằng dữ liệu mô phỏng thay cho thử thật.
- [ ] Xác minh chỉ tài khoản được phép truy cập, không lộ key, không mở cổng ứng dụng công khai và không tự chuyển sang dịch vụ trả phí.
- [ ] Hoàn tất một vòng sao lưu, phục hồi và đăng nhập lại. Có README triển khai, cập nhật, xử lý lỗi MIDI và khôi phục bằng tiếng Việt.
