# Kế hoạch tổng thể · Tự học piano với Yamaha YDP-105

Đã duyệt ngày 26/12/2026. Đã thêm [chương Tiết tấu](11-tiet-tau.md). Đã thêm tiếng Anh và rà soát giáo trình tại [Phase 10](10-song-ngu-va-ra-soat.md). Đang nghiệm thu [Phase 09](09-gia-su-tuong-tac.md) từ checkpoint `75d15b7`. Đã lưu [Phase 08](08-van-hanh.md) tại `8a1e4ea`. Đã bổ sung [29 bài quen thuộc](05-thu-vien.md#bổ-sung-bài-quen-thuộc--26122026) vào thư viện. Xem [rà soát trước production](kiem-tra-production.md). Mốc [Phase 07](07-noi-dung.md) ở commit `3780d74`. Mốc [Phase 06](06-gia-su.md) ở commit `0fffee9`. Mốc [Phase 05](05-thu-vien.md) ở commit `31f1dfe`. Mốc [Phase 04](04-giao-trinh.md) ở commit `82a8236`. Mốc [Phase 03](03-luyen-tap.md) ở commit `bec5c9c`. Mốc [Phase 02](02-dan.md) ở commit `24c4bb7`. Mốc Phase 01 ở commit `45240e7`. Người mới có thể tự kết nối đàn, hoàn thành một bài học bằng tiếng Việt, hiểu mình cần sửa gì và tập tiếp trên thiết bị khác. Đích dài hạn là đọc nhạc và chơi độc lập những bản nhạc phim yêu thích.

## Phạm vi đã chọn

- Một hoặc vài người học trong danh sách ALLOWED_EMAIL đăng nhập bằng Google trên MacBook, máy Windows và iPad. YDP-105 kết nối USB-C sang USB-B. iPad có đủ chức năng, ưu tiên cắm trực tiếp, dự phòng bằng máy tính chuyển tiếp MIDI.
- Giáo viên cá nhân từ con số 0, từ tư thế đến biểu diễn. Mục tiêu 150–200 bài học, hàng trăm bài tập. Gia sư tự điều chỉnh kế hoạch mỗi ngày, vẫn cho phép chọn bài tự do.
- Thư viện tích hợp và nhập MIDI/MusicXML cá nhân. Ưu tiên nhạc phim hùng tráng, giàu cảm xúc theo gu Oogway Ascends và Optimus. Hai tên này mô tả sở thích. Danh mục nhạc hiện đại chơi được phụ thuộc nguồn bản phối có quyền sử dụng.
- Giao diện Premium Cinematic bằng tiếng Việt, có thêm tiếng Anh. Khuông nhạc đồng bộ nốt rơi, bàn phím và các lớp gợi ý có thể tắt.
- Gemini API Free Tier cho hỏi đáp và Live bằng giọng nói. Người học có thể học tiếp khi hết hạn mức.
- Next.js, shadcn/ui, SQLite, Docker Compose trên VPS hiện có, dùng tên miền qua Nginx Proxy Manager và mạng npm_network.

## Buổi học mẫu đề xuất

Lần đầu, người học thử một phím, tìm Đô giữa rồi tập một câu ngắn có hướng dẫn. Khi bấm sai, màn hình giữ vị trí và chỉ hướng cần di chuyển. Khi đã quen, người học thử lại theo nhịp. Trang kết quả chỉ ra đoạn cần tập, có nút mở ngay đoạn đó.

Lần sau, nếu thường vào chậm ở ô 3, trang chủ đề xuất tập ô 2–4 ở tốc độ thấp hơn. Đổi từ Mac sang iPad vẫn thấy bài vừa tập, tốc độ và đề xuất đó. Khi thiếu dữ liệu, ứng dụng giải thích cần thử gì để đánh giá.

## Lộ trình đề xuất

Mỗi liên kết là một phiếu triển khai gồm đầu vào, việc cần làm, tiêu chí kiểm tra và cách xử lý khi gặp lỗi. Các con số dưới đây là mục tiêu để duyệt.

| Giai đoạn | Đầu ra người học có thể thử | Phụ thuộc |
|---|---|---|
| [01 · Nền tảng và kết nối](01-nen-tang.md) | Đăng nhập, kiểm tra đàn và khả năng dùng mic trên ba thiết bị | VPS thử nghiệm, thiết bị thật để xác nhận |
| [02 · Đàn tương tác](02-dan.md) | Chơi tự do, xem phím, lực và pedal, tập với máy đếm nhịp | 01 |
| [03 · Phòng luyện](03-luyen-tap.md) | Tập một đoạn bằng hai cách hiển thị đồng bộ và xem lỗi | 02 |
| [04 · Giáo trình đầu tiên](04-giao-trinh.md) | Học 24 bài đầu, lưu tiến độ và tiếp tục trên máy khác | 03 |
| [05 · Thư viện](05-thu-vien.md) | Nhập và luyện tác phẩm cá nhân, quản lý bộ sưu tập | 03–04 |
| [06 · Gia sư](06-gia-su.md) | Nhận kế hoạch thích ứng, hỏi đáp và nói chuyện bằng tiếng Việt | 04–05 |
| [07 · Giáo trình đầy đủ](07-noi-dung.md) | Đạt 168 bài và 336 bài tập, có nhánh luyện nhạc phim | 04–06 |
| [08 · Vận hành](08-van-hanh.md) | Học trên tên miền thật, kiểm tra khôi phục và hiệu năng | 01–07 |
| [09 · Gia sư tương tác](09-gia-su-tuong-tac.md) | Tập từng phím, nhận phản hồi, nghe mẫu chậm và hỏi Live | 04, 06–08 |
| [10 · Song ngữ và rà soát](10-song-ngu-va-ra-soat.md) | Dùng ứng dụng bằng tiếng Anh, biết giáo trình còn thiếu gì | 07, 09 |
| [11 · Tiết tấu](11-tiet-tau.md) | Đọc và chơi móc đơn, móc kép, chấm dôi, chùm ba, 3/4 và 6/8 | 04, 10 |

Có thể soạn nội dung 07 sau khi chốt mẫu bài ở 04. Cần kiểm tra lại toàn bộ với thư viện và gia sư trước khi nghiệm thu. Thử rủi ro thiết bị ngay ở 01. Nếu thiếu đàn, ghi trạng thái “chưa xác minh” và tiếp tục phần chạy được bằng dữ liệu mô phỏng.

## Tài liệu kỹ thuật

- [Kiến trúc, nguồn dữ liệu, schema và API](kien-truc.md)
- [Màn hình, hệ thống thiết kế và khả năng tiếp cận](giao-dien.md)
- [Kiểm thử, triển khai và phục hồi](08-van-hanh.md)

## Phạm vi và điểm cần kiểm chứng

- Dùng pnpm. Local và test hỗ trợ email, mật khẩu. Chỉ production dùng npm_network và bắt buộc Google. Mốc 24 bài là lần phát hành đầu để tự học liên tục.
- Kiểm chứng đường MIDI trên iPad, định dạng file thực tế và quyền truy cập Gemini bằng thử nghiệm ở phase tương ứng. Chưa có kết quả đo trên thiết bị, VPS hay tài khoản thật.
- Tên miền cụ thể, email cho phép và khóa dịch vụ là cấu hình lúc triển khai. Không đưa bí mật vào tài liệu.

## Quy ước cho AI agent

Phase 01 đã tạo `DESIGN.md` và `AGENTS.md` ở thư mục gốc trước khi xây giao diện. [Kế hoạch UI](giao-dien.md) mô tả cách duy trì hai tệp. Dùng Better Auth với Google và Drizzle SQLite theo [thiết kế xác thực](kien-truc.md#đăng-nhập-cá-nhân).

## Quy ước bàn giao

Mỗi phase bắt đầu bằng việc đọc kế hoạch tổng thể, thiết kế liên quan và kết quả phase trước. Khi kết thúc, ghi phiên bản, ca đã chạy, kết quả, giới hạn và việc còn lại. Tách kết quả mô phỏng khỏi thiết bị thật. Chỉ chuyển dữ liệu mẫu vào bản phát hành nếu nguồn đã được kiểm tra.

Nguồn ý tưởng là [Pianio](https://pianio.org/) và [mô tả dự án](https://github.com/ismaelponce/pianio). Tham khảo cách luyện tự do, theo nhịp, lặp đoạn và theo dõi pedal. Chưa kiểm thử trực tiếp giao diện Pianio.
