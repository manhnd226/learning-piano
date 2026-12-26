# Aria Piano

Phòng tập piano tiếng Việt cho Yamaha YDP-105. Phase 01 có đăng nhập, thử MIDI, thử micro và xuất báo cáo. Xem [kế hoạch](docs/plans/README.md), [quy chuẩn giao diện](DESIGN.md) và [hướng dẫn agent](AGENTS.md).

## Mở trên máy cá nhân

Dùng Node.js 24 và pnpm 11.18.0. Nếu máy chưa có pnpm, bật Corepack bằng `corepack enable`. Lần đầu tải mã cần cài phụ thuộc bằng `pnpm install --frozen-lockfile`. Nếu better-sqlite3 cần biên dịch, máy cần Python 3 và công cụ build C++.

```sh
pnpm dev
```

Mở [localhost:3100](http://localhost:3100) bằng Chrome hoặc Edge. Local chạy trực tiếp trên loopback, không cần Docker, npm_network hay khóa Google. Cổng 3000 được giữ cho tiến trình khác.

- Lần đầu, lệnh tạo `.env.local` với quyền đọc riêng, email `piano@localhost.test`, mật khẩu ngẫu nhiên và SQLite tại `data/local.db`. Đọc `LOCAL_PASSWORD` trong tệp để đăng nhập. Không gửi tệp này cho người khác.
- Nếu đã có `.env.local`, lệnh giữ nguyên tệp. Kiểm tra các biến theo [.env.example](.env.example). Để đổi mật khẩu, sửa LOCAL_PASSWORD (tối thiểu 12 ký tự), chạy `pnpm seed` và khởi động lại. Lệnh này thu hồi phiên của tài khoản đã cập nhật.
- Đăng nhập mật khẩu chỉ khả dụng khi APP_ENV là local hoặc test, URL là HTTP loopback và NODE_ENV khác production. Tắt đăng ký công khai. Để thử Google riêng, dùng DB thử khác, bỏ LOCAL_PASSWORD, cấu hình Google và ALLOWED_EMAIL. Không tự liên kết tài khoản mật khẩu và Google trùng email.
- Khi muốn chạy môi trường thử riêng, đặt APP_ENV=test và DATABASE_PATH=./data/test.db trong tệp local. Dùng mật khẩu thử riêng. `pnpm seed` tạo tài khoản nếu DB đã tồn tại.

## Thử YDP-105

1. Bật đàn, cắm đầu USB-B vào USB TO HOST, đầu USB-C vào máy. Mở trang thiết lập sau đăng nhập. Chọn **Kết nối đàn** và cấp quyền MIDI. Nếu có nhiều cổng, chọn cổng của đàn.
2. Tìm Đô giữa C4, nhấn và nhả 30 lần, thử 5 hợp âm ba phím và 5 lần đạp rồi nhả pedal phải. Xem nốt, lực nhấn, số lượt và trạng thái pedal. Trang chỉ quan sát tín hiệu, hãy nghe loa đàn.
3. Chọn **Thử micro** nếu muốn. Nói thử, quan sát thanh âm lượng. Dừng thủ công hoặc chờ 10 giây. Tải báo cáo JSON trước khi đổi cổng, rút cáp hay đặt lại. Ghi thêm loại cáp và phiên bản hệ điều hành thực tế.
4. Rút cáp, cắm lại và kiểm tra mỗi lần bấm chỉ ghi một lượt. Khi không thấy thiết bị, kiểm tra quyền MIDI, cáp dữ liệu và cổng đang chọn.
5. Trên iPad dùng URL HTTPS đã triển khai với trình duyệt hỗ trợ Web MIDI. Địa chỉ localhost của máy tính chỉ dùng được ngay trên máy đó. Chưa có xác nhận phần cứng iPad. Nếu OAuth hoặc MIDI không hoạt động, ghi rõ trình duyệt và bước lỗi để đánh giá cầu nối.

## Kiểm thử

- `pnpm check` kiểm tra TypeScript, Biome, định dạng DESIGN.md, màu theme, chủ sở hữu và sự kiện MIDI.
- `pnpm smoke` trong terminal thứ hai khi dev đang mở. Dùng Chrome đã cài, tài khoản local, MIDI và micro giả lập. Ảnh 4 kích thước lưu ở test-results. Có thể dùng Chromium qua `pnpm exec playwright install chromium` rồi `CHROME_CHANNEL=chromium pnpm smoke`.
- `pnpm build` tạo bản Next.js standalone. Docker đóng gói thêm static và migration. `pnpm migrate` chạy trên DATABASE_PATH của tiến trình, mặc định data/aria.db. Ứng dụng tự áp dụng migration khi mở DB.

Để thử riêng image production trên máy có Docker, chạy `docker build -t aria-piano:phase01 .` rồi `sh scripts/docker-smoke.sh`. Bài thử dùng khóa giả, kiểm tra URL chuyển hướng Google, HTTP, lưu SQLite qua restart và dọn container, volume thử. Không cần tạo npm_network để chạy bài thử này.

## Production trên VPS

1. Chuẩn bị tên miền và chứng chỉ TLS trong Nginx Proxy Manager. Trong Google Cloud tạo OAuth client loại Web, đăng ký URI dạng `https://piano.example.com/api/auth/callback/google`, thay đúng tên miền. URL phải khớp với BETTER_AUTH_URL.
2. Tạo tệp `.env.production` riêng trên VPS với quyền 600. Khai báo BETTER_AUTH_URL là origin HTTPS, BETTER_AUTH_SECRET ngẫu nhiên (có thể tạo bằng `openssl rand -hex 32`), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET và ALLOWED_EMAIL. Không đưa mật khẩu thử vào production.
3. Kiểm tra `docker network inspect npm_network`. Nginx Proxy Manager phải cùng mạng này. Chạy `docker compose --env-file .env.production config -q` rồi `docker compose --env-file .env.production up -d --build`. Compose không công khai port ra host. NPM chuyển tiếp HTTP tới `learning-piano:3000`. Bật HTTPS và chuyển tiếp host, scheme gốc.
4. Kiểm tra `/api/health`, đăng nhập Google bằng email được phép rồi thử tài khoản khác. DB ghim Google sub của chủ sở hữu. Chỉ thay ALLOWED_EMAIL sẽ không chuyển quyền sang danh tính mới.
5. Volume piano-data tại /data giữ DB qua restart. Sao lưu trước khi nâng cấp theo [quy trình vận hành](docs/plans/08-van-hanh.md). Dừng bằng `docker compose --env-file .env.production down` và giữ volume.

## Giới hạn hiện tại

Chưa có bài học, âm mẫu hoặc Gemini trong Phase 01. Cầu nối iPad là phương án dự phòng sau kiểm tra thiết bị. Xem [biên bản phase](docs/plans/01-nen-tang.md).
