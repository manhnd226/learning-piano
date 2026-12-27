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

## Biên bản local ngày 26/12/2026

Mốc trước là `3780d74`. Xem [hướng dẫn VPS, cập nhật và quay lui](../van-hanh.md). Image thử ARM64 `aria-piano:phase08-test` có ID `sha256:6353b59e2639e83ff4eac9d9f14ef11c2d3fe63a9bda01ef22a8dd91c89cbb56`. Đây là image thử trên Docker Desktop, cần ghi ID bản build cho kiến trúc VPS riêng.

| Phạm vi | Kết quả đã đo | Chưa xác minh |
|---|---|---|
| 01 · Xác thực | Kiểm tra chủ tài khoản và phiên, Google redirect giả, chặn đăng nhập email trong image, trang riêng chuyển hướng và API trả 401 | OAuth thật, tài khoản khác, DNS, TLS và NPM |
| 02 · Đàn | Chrome với MIDI và mic mô phỏng ở 1366×768, 1024×768, 768×1024, 390×844. WebKit cảm ứng hai hướng. P95 từ MIDI mô phỏng đến khung hình lần lượt 17,7 / 26,6 / 22,1 / 17,9 ms, mỗi cỡ 40 mẫu | USB thật trên MacBook, Windows, iPad và cầu nối |
| 03 · Phòng luyện | Bốn chế độ, ngắt cổng, mất mạng mô phỏng, lưu lại và lặp. Chrome 1024×768 với hai lớp trong 3,5 giây đạt 60,0 lần cập nhật vị trí nốt mỗi giây, P95 khoảng cách 16,8 ms. Độ lệch quy đổi khi tạm dừng 0,031 ms | Buổi 30 phút mỗi thiết bị, FPS thực và độ trễ âm thanh |
| 04 · Học | Bài 01, 07, 24, học lại, lịch sử và đồng bộ Chrome sang WebKit | Chơi trên đàn thật |
| 05 · Nhạc | Nhập MIDI/XML, phân quyền và tải lại tệp XML khớp từng byte sau phục hồi | Tập tin thực tế khác của người học |
| 06 · Gia sư | Kế hoạch, hạn mức, lỗi nhà cung cấp, Chat, Live và mic giả lập | Quyền Free Tier, model Live, thu mic đồng thời MIDI |
| 07 · Nội dung | Ma trận 168 bài, 336 bài tập, 32 khuông, bài 113, 168 và mục tiêu | Duyệt sư phạm, nghe từng bản và thử đầu, giữa, cuối chương |
| 08 · Vận hành | Compose kiểm tra được cấu hình thường và phục hồi. Image chạy user node, dừng khi thiếu cấu hình, health và restart thành công. Phục hồi sang volume Docker riêng mất 11 ms trên DB thử một người dùng | Dữ liệu và thời gian ngừng dịch vụ thật, lịch và nơi lưu ngoài VPS |

Đã chạy `pnpm install --frozen-lockfile`, `pnpm check` (37/37), `pnpm build`, `pnpm smoke`, `pnpm test:practice`, `pnpm test:touch`, `pnpm test:learn`, build Docker và `sh scripts/docker-smoke.sh`. Không thay đổi bộ lập lịch nhịp.

Bài thử SQLite riêng tạo bản trước migration 0005, sao lưu khi có WAL, phục hồi rồi nâng cấp bản sao. Từ chối sai khóa, bản mã đã đổi và ghi đè đích. Bài thử trình duyệt dừng server, sao lưu 41 ms và phục hồi 15 ms vào DB mới. Đối chiếu toàn bộ số bản ghi, gồm 1 tệp, 3 lượt tập và 11 sự kiện học. Khởi động lại, đăng nhập lại bằng tài khoản test trong phiên trình duyệt sạch, mở đoạn ô 1–1 và kiểm tra mục tiêu Vệt sao. Thời gian đo chỉ gồm thao tác dữ liệu, không gồm khởi động server.

Chưa nghiệm thu production. Giữ các điều kiện bàn giao trên mở cho đến khi thử tên miền, thiết bị, OAuth và Gemini thật. Không thiết lập lịch tự động hay thay đổi hạ tầng bên ngoài.

## Makefile triển khai · bổ sung 27/12/2026

Thêm `Makefile` và `scripts/deploy.sh` theo đúng quy trình thủ công, xem [cách dùng](../van-hanh.md#triển-khai-bằng-makefile). Đã thử trên Docker Desktop với dữ liệu giả: cài mới, nâng cấp, triển khai lại cùng commit, sao lưu, quay lui rồi nâng cấp tiếp, migration làm mất bản ghi và cấu hình trỏ nhầm volume. Chưa thử trên VPS, tên miền, NPM và OAuth thật. Đã thử thêm trong container Linux với tài khoản UID 1001 không đọc được thư mục sao lưu của UID 1000, và ca giả lập image đang chạy không còn trên máy.
