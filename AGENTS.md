# Learning Piano

Đọc [kế hoạch](docs/plans/README.md) và [Phase 09](docs/plans/09-gia-su-tuong-tac.md) trước khi sửa. Xem [kiến trúc](docs/plans/kien-truc.md) khi đổi hợp đồng. Cập nhật liên kết phase khi bàn giao.

- Đọc [DESIGN.md](DESIGN.md) trước khi sửa UI. Tái dùng shadcn/ui và token ngữ nghĩa. Đổi chuẩn thì cập nhật thiết kế, theme và kiểm thử cùng lúc.
- Giao diện có tiếng Việt và tiếng Anh, mặc định tiếng Việt. Viết câu gốc bằng tiếng Việt, hiển thị qua `tr()` và thêm bản dịch vào `src/lib/i18n`. Lưu trạng thái và dữ liệu bằng câu tiếng Việt, chỉ dịch lúc hiển thị. Khi đổi chữ, chạy `pnpm check` và `pnpm test:english`. Xem [Phase 10](docs/plans/10-song-ngu-va-ra-soat.md).
- Không đưa khóa, dữ liệu tài khoản hoặc quyền quản trị vào client. Kiểm tra chủ sở hữu phía server cho trang và API riêng.
- MIDI và mic chỉ mở sau thao tác người học. Riêng MIDI được tự nối lại khi tải trang nếu người học từng kết nối và trình duyệt còn giữ quyền, không tự hiện hộp thoại xin quyền. Dọn listener và track khi rời trang. Tách kết quả mô phỏng và thiết bị thật.
- Node 24, pnpm install --frozen-lockfile. Chạy pnpm check, pnpm build và pnpm smoke. Kiểm tra UI ở 1366×768, 1024×768 và 768×1024. Ghi giới hạn chưa kiểm chứng khi bàn giao.
- Local dùng pnpm dev trên localhost:3100, không cần Docker. Chạy pnpm smoke và pnpm test:practice khi dev server đang mở. Chỉ production dùng npm_network và Google OAuth bắt buộc.
- Dùng chung hình học phím trong `src/lib/music/geometry.ts`. Mỗi lần đổi bộ lập lịch nhịp, chạy `pnpm test:clock` để đo 10 phút bằng Web Audio. Giữ riêng số đo khung hình MIDI và độ lệch khi gõ.
- Khi sửa phòng luyện, giữ chung tick cho khuông, nốt rơi và âm mẫu. Kiểm tra điểm, lặp A–B, mất kết nối và hàng đợi theo tài khoản. Xem [Phase 04](docs/plans/04-giao-trinh.md) trước khi nối giáo trình.
- Khi thay đổi giáo trình, giữ mã và phiên bản cũ để đọc lịch sử. Chạy `pnpm test:learn` bằng Chrome và WebKit. Kiểm tra [Phase 05](docs/plans/05-thu-vien.md) trước khi triển khai thư viện.
- Khi đổi thư viện, chạy `pnpm test:learn` với SQLite tạm. Dùng thời điểm gốc để phát và chấm MIDI. Giữ bản riêng trong SQLite, chỉ dựng khuông từ dữ liệu đã kiểm tra. Đọc [Phase 06](docs/plans/06-gia-su.md) trước khi nối gia sư. Không tự gửi tệp sang Gemini.
- Khi đổi gia sư, giữ kế hoạch dùng được khi thiếu Gemini. Chạy `pnpm test:learn` với mic và Gemini mô phỏng, kiểm tra dữ liệu gửi đi, lệnh ngoài phạm vi và dọn mic. Không xem ca mô phỏng là xác nhận Free Tier thật. Đọc [Phase 07](docs/plans/07-noi-dung.md) trước khi mở rộng giáo trình.

- Bài có nốt nhỏ hơn một phách hoặc không phải nhịp 4/4 dùng `meter` và `source` trong `src/lib/learn/meter.ts`. Thứ tự học khác thứ tự mã từ bản 9, tìm bài theo `id`, không theo vị trí. Xem [Phase 11](docs/plans/11-tiet-tau.md).
- Khi đổi nội dung, chạy `pnpm exec tsx scripts/course.ts --matrix` và rà soát ma trận. Giữ riêng kết quả kiểm thử dữ liệu và nghe chơi trên đàn thật. Đọc [Phase 08](docs/plans/08-van-hanh.md) trước khi triển khai production.
- Khi sửa vận hành, chạy thử image và phục hồi trên volume tách biệt theo [hướng dẫn VPS](docs/van-hanh.md). Không đưa dữ liệu, khóa hoặc bản sao vào image. Tách kết quả thử local khỏi nghiệm thu trên tên miền thật.
- Giữ lượt thử của Gia sư tách khỏi lượt chấm điểm. Thử cả bàn phím mô phỏng và sự kiện MIDI, kiểm tra xác nhận lệnh, dọn phiên Live và khả năng tập khi không có khóa.
