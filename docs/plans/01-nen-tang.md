# 01 · Đăng nhập và thử đàn

[Master Plan](README.md) · [Giao diện](giao-dien.md) · [Kiến trúc](kien-truc.md)

**Đầu ra** là trang kiểm tra cá nhân có thể đăng nhập qua HTTPS, bấm phím và quan sát tín hiệu. Cần môi trường thử, tài khoản Google được phép và quyền truy cập thiết bị để nghiệm thu thực tế.

## Trình tự

1. Viết `AGENTS.md` và `DESIGN.md` ở gốc theo [quy ước UI](giao-dien.md). Chốt phiên bản tương thích của Node, Next.js App Router, TypeScript, shadcn/ui, Tailwind, Drizzle và SQLite. Khóa phụ thuộc, thiết lập kiểm tra kiểu, lint, unit và smoke test. Tạo bố cục tiếng Việt, đăng nhập và trang thiết lập.
2. Dựng Compose với volume ghi được, migration có phiên bản và mạng ngoài npm_network. Kiểm tra HTTPS qua NPM trên địa chỉ thử theo [08](08-van-hanh.md).
3. Dùng Better Auth theo [quy tắc chủ tài khoản](kien-truc.md#đăng-nhập-cá-nhân). Đăng ký callback HTTPS tại /api/auth/callback/google trên tên miền thật. Chỉ cho phép email đã xác minh trùng cấu hình lúc khởi tạo, sau đó khóa vào Google sub. Không tự nhận tài khoản đầu tiên nếu thiếu cấu hình. Bảo vệ trang, API, file và phiên Live. Cookie Secure, HttpOnly, SameSite phù hợp với callback.
4. Sau thao tác “Kết nối đàn”, yêu cầu MIDI không SysEx, chọn cổng, thử Đô giữa, hợp âm, nhả phím và pedal. Ghi tên thiết bị thực, phiên bản hệ điều hành, trình duyệt và cáp. Kiểm tra mic riêng, không tự mở khi đăng nhập.
5. Thử Chrome trên Mac, Chrome hoặc Edge trên Windows và trình duyệt Web MIDI chuyên dụng trên iPad. Thử đồng thời đăng nhập Google, MIDI và mic. Nếu OAuth bị chặn trong trình duyệt chuyên dụng, kiểm tra phương án Safari với cầu nối, không sao chép cookie.
6. Nếu cần, ghép máy tính nhận USB với iPad bằng mã dùng một lần, hết hạn sau 60 giây và xác nhận ở cả hai máy đã đăng nhập. Ưu tiên kênh dữ liệu WebRTC nội mạng, trao đổi tín hiệu qua WSS. Nếu kết nối trực tiếp thất bại, thử chuyển tiếp qua WSS, đo lại độ trễ trước khi cho chấm nhịp. Ngắt ghép thu hồi phiên và xóa phím đang giữ.

## Nghiệm thu

- [x] Từ AGENTS.md, một agent mới tìm được DESIGN.md, phase hiện tại và lệnh kiểm tra. Thử đổi sai một token trong bản thử để xác nhận kiểm tra phát hiện sai lệch.
- [ ] Thử thiếu ALLOWED_EMAIL, email chưa xác minh, cùng email khác sub và hai lượt khởi tạo đồng thời. Chỉ danh tính hợp lệ được vào, tối đa một chủ sở hữu. Từ 30/12/2026, ALLOWED_EMAIL nhận nhiều email và mỗi người có dữ liệu riêng.
- [ ] Người lạ, email sai và phiên hết hạn không thể tải file hay gọi API riêng. Đăng xuất vô hiệu hóa phiên.
- [ ] Mỗi nền tảng có báo cáo đường kết nối, thử ít nhất 30 lần nhấn/nhả, 5 hợp âm và 5 lần pedal. Rút và cắm lại không nhân đôi tín hiệu.
- [ ] Trên iPad ghi riêng kết quả USB và cầu nối nếu dùng. Nếu cả hai thất bại, ghi rõ điểm nghẽn và chưa công nhận hỗ trợ đầy đủ.
- [ ] Khởi động lại container vẫn giữ tài khoản. Mọi thay đổi hạ tầng thử có thể hoàn tác bằng cách gỡ cấu hình thử và phục hồi bản trước.

Tham chiếu [Yamaha](https://data.yamaha.com/files/download/other_assets/0/1561690/ydp105_en_om_a0.pdf#page=9), [Web MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess), [MIDIWeb Browser](https://apps.apple.com/us/app/midiweb-browser/id6757226617), [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect) và [callback OAuth](https://developers.google.com/identity/protocols/oauth2/web-server).

## Biên bản triển khai ngày 26/12/2026

- Đã triển khai bản local và cấu hình production. Theo yêu cầu mới, chạy bằng pnpm, local và test có email/mật khẩu. Mạng npm_network chỉ dùng khi triển khai production. [README](../../README.md) ghi lệnh và cấu hình.
- Node 24, pnpm 11.18.0, Next.js 16.5.3, Better Auth 1.7.32. Schema Drizzle sinh từ Better Auth, bổ sung owner_profile và migration 0000.
- Đã kiểm tra kiểu, lint, đổi sai màu, hạn chế môi trường, dữ liệu chủ tài khoản và parser MIDI. Thử hai lần ghim cùng chủ trên SQLite đồng bộ, chưa mô phỏng hai tiến trình OAuth đồng thời.
- Chrome qua Playwright với MIDI và micro giả lập. Đã thử 30 lượt nhấn/nhả, 5 hợp âm, 5 lần pedal, rút và gắn lại. Đã thử sai mật khẩu, chặn đăng ký, đăng nhập, đăng xuất và phát lại cookie đã thu hồi. Ảnh giao diện 1366×768, 1024×768, 768×1024, 390×844.
- Docker cục bộ với biến thử và volume riêng. Kiểm tra cấu hình Compose, URL chuyển hướng Google với thông tin giả, health, trang riêng, chặn mật khẩu production và duy trì bản ghi thử qua restart. Không thay đổi mạng hoặc dữ liệu VPS.
- Còn chờ OAuth thật qua HTTPS, NPM trên VPS, dây cáp và YDP-105 thật trên Mac, Windows, iPad. Chưa có căn cứ nghiệm thu iPad hoặc kiểm chứng cầu nối. Không tính mô phỏng là thử thiết bị.
