# Aria Piano

Phòng tập piano bằng tiếng Việt và tiếng Anh cho Yamaha YDP-105. Đổi ngôn ngữ bằng nút **EN** hoặc **VI** ở đầu trang. Ứng dụng có gia sư cá nhân, 61 bản nhạc tích hợp gồm bài quen thuộc, Giáng sinh, cổ điển và điện ảnh nguyên bản, 188 bài học, 376 bài tập và phòng luyện với khuông nhạc, nốt rơi và chấm điểm. Xem [kế hoạch](docs/plans/README.md), [quy chuẩn giao diện](DESIGN.md) và [hướng dẫn agent](AGENTS.md).

## Mở trên máy cá nhân

Dùng Node.js 24 và pnpm 11.18.0. Nếu máy chưa có pnpm, bật Corepack bằng `corepack enable`. Lần đầu tải mã cần cài phụ thuộc bằng `pnpm install --frozen-lockfile`. Nếu better-sqlite3 cần biên dịch, máy cần Python 3 và công cụ build C++.

```sh
pnpm dev
```

Mở [localhost:3100](http://localhost:3100) bằng Chrome hoặc Edge. Local chạy trực tiếp trên loopback, không cần Docker, npm_network hay khóa Google. Cổng 3000 được giữ cho tiến trình khác.

- Lần đầu, lệnh tạo `.env.local` với quyền đọc riêng, email `piano@localhost.test`, mật khẩu ngẫu nhiên và SQLite tại `data/local.db`. Đọc `LOCAL_PASSWORD` trong tệp để đăng nhập. Không gửi tệp này cho người khác.
- Nếu đã có `.env.local`, lệnh giữ nguyên tệp. Kiểm tra các biến theo [.env.example](.env.example). Để đổi mật khẩu, sửa LOCAL_PASSWORD (tối thiểu 12 ký tự), chạy `pnpm seed` và khởi động lại. Lệnh này thu hồi phiên của tài khoản đã cập nhật.
- Đăng nhập mật khẩu chỉ khả dụng khi APP_ENV là local hoặc test, URL là HTTP loopback và NODE_ENV khác production. Tắt đăng ký công khai. Để thử Google riêng, dùng DB thử khác, bỏ LOCAL_PASSWORD, cấu hình Google và ALLOWED_EMAIL. Không tự liên kết tài khoản mật khẩu và Google trùng email.
- `ALLOWED_EMAIL` nhận nhiều email cách nhau bằng dấu phẩy, ví dụ `a@example.com,b@example.com`. Mỗi email có tiến độ, thư viện và kế hoạch riêng. Trên local, các tài khoản dùng chung `LOCAL_PASSWORD`. Sau khi thêm email, chạy `pnpm seed` rồi khởi động lại.
- Khi muốn chạy môi trường thử riêng, đặt APP_ENV=test và DATABASE_PATH=./data/test.db trong tệp local. Dùng mật khẩu thử riêng. `pnpm seed` tạo tài khoản nếu DB đã tồn tại.

## Tập với gia sư trong bài học

Mở [bài 06](http://localhost:3100/learn/06) hoặc [bài 09](http://localhost:3100/learn/09) và chọn **Hướng dẫn → Gia sư → Chỉ cách tập**. Ở màn hình tìm hiểu, bạn đang thử bài tập đầu bằng bàn phím mô phỏng. Muốn dùng Yamaha, vào bài tập, chọn **Kết nối đàn** rồi mở Gia sư trước khi nhấn Bắt đầu.

1. Chọn **Nghe chậm** (40 BPM) hoặc **Nghe mẫu** (60 BPM). Nhìn các chấm trên phím. Thử chơi sau khi mẫu kết thúc. Có thể dùng **Đọc từng bước** nếu máy có giọng Việt.
2. Nhấn và nhả từng phím. Nếu có nhiều chấm, giữ các phím cùng lúc rồi thả hết. Để tập hợp âm trên máy tính, dùng MIDI hoặc màn hình đa điểm. Chế độ này tập đúng phím, lượt chính mới chấm nhịp.
3. Sau hai lỗi trong lượt hoặc 12 giây chờ, xem gợi ý sửa. Với bài dài hơn hai nhóm, **Chia nhỏ** chọn hai nhóm gần chỗ đang tập. **Lặp đoạn** để thử lại, **Cả bài** để ghép lại.
4. Chọn **Về bài học** rồi **Bắt đầu** để ghi kết quả. Lượt thử không thay đổi điểm hoặc lịch sử.

**Hướng dẫn cùng Live** là tùy chọn. Nếu đã cấu hình Live, đọc thông báo và chọn **Đồng ý và bật mic** ở lần đầu. Gemini dẫn từng bước, chỉ phím và phát mẫu. Chia nhỏ hoặc tập lại cần bạn nhấn **Đồng ý**. Live nhận kết quả từng bước, mic có thể thu cả tiếng đàn. Các sự kiện MIDI được xử lý tại máy. Xem [kế hoạch và giới hạn Phase 09](docs/plans/09-gia-su-tuong-tac.md).

## Hỏi AI ở mọi trang

Sau khi đăng nhập, nhấn **Hỏi AI** ở góc dưới bên phải. Lần đầu chọn **Đồng ý và bật mic**, các lần sau mic bật ngay khi mở. Gemini không chào, bạn cứ hỏi. Thử hỏi “giải thích khuông nhạc này”, “ô 2 chơi thế nào” hoặc “nhập bản nhạc ở đâu”. Gemini đọc nội dung bài học hoặc tối đa 12 ô quanh chỗ đang tập và tên các nút trên trang. Khi đang vướng, hỏi “giờ bấm nốt nào” hoặc “sao nãy báo sai”. Gemini chỉ nhận vị trí, phím vừa bấm nhầm và phím đang giữ vào lúc cần trả lời. Có thể hỏi ngay khi đang ở **Chờ đúng nốt**. Khi nghe mẫu, Theo nhịp hoặc Biểu diễn, tạm dừng rồi hỏi. Gemini làm nổi nút, bạn tự bấm. Phiên giữ nguyên khi chuyển trang trong ứng dụng, kết thúc khi tải lại hoặc ẩn trang. Với bản nhạc tự nhập, nốt và tên bài chỉ được gửi khi bật **Cho AI đọc bản nhạc cá nhân này**.

## Học từ đầu

Trong bài học, nhấn **Hướng dẫn**. Nếu đang chơi hoặc nghe mẫu, nhấn **Dừng** trước. Chọn **Đọc từng bước** nếu máy có giọng Việt cục bộ. Hướng dẫn không cần mic hoặc khóa Gemini.

- [Bài 05](http://localhost:3100/learn/05) · Đếm đủ hai phím đen nằm giữa hai khoảng rộng. Bài tập 2 yêu cầu bỏ qua cụm ba bên trái để đến cụm hai kế tiếp.
- [Bài 06](http://localhost:3100/learn/06) · Lượt đầu chơi cụm ba từ trái sang phải. Lượt sau chuyển sang cụm ba kế bên phía trái, dùng tay trái chơi từ phải sang trái.
- Nhấn **Tiếp theo** rồi **Chơi thử**. Nhấn và nhả từng phím theo chấm vàng. Trong phần tìm hiểu, dùng đàn mô phỏng. Nếu muốn dùng Yamaha, vào bài tập, chọn **Kết nối đàn** rồi mở hướng dẫn. Lượt thử không lưu điểm. Chọn **Về bài học** để làm bài chính.


Sau khi đăng nhập, [trang chủ](http://localhost:3100/) đề xuất bài tiếp theo. Mở [giáo trình](http://localhost:3100/learn) để chọn bài hoặc học lại. Bắt đầu với [bài 01](http://localhost:3100/learn/01) để thử kết nối, [bài 07](http://localhost:3100/learn/07) để tìm Đô giữa và [bài 24](http://localhost:3100/learn/24) để thử chơi tám phách.

- Đọc ví dụ, chọn **Vào bài tập**. Tự kiểm tra tư thế theo hình. Khi thấy bàn phím, chọn **Kết nối đàn** để dùng USB hoặc chạm phím mô phỏng. Bật **Tiếng web** khi cần. Chọn **Bắt đầu** trước khi chơi.
- Bài theo nhịp có tiếng đếm vào, thường là bốn tiếng, nhịp 3/4 có ba tiếng. Mỗi ô trên màn hình ứng với một phách. T chỉ tay trái, P chỉ tay phải. Mở **Lỗi thường gặp và cách sửa** nếu chưa đạt.
- Nếu mất mạng sau khi đã tải bài, có thể hoàn thành bài trong trang đang mở. Giữ dữ liệu trình duyệt. Chờ trạng thái **Đã đồng bộ** trước khi chuyển thiết bị. Đăng nhập cùng tài khoản trên cùng máy chủ để tiếp tục. Localhost của hai máy có hai cơ sở dữ liệu riêng.
- Từ [bài 113](http://localhost:3100/learn/113), tập hợp âm rải, mẫu lặp, giai điệu nổi và cao trào. Trong bài học, mở **Áp dụng** để tập đúng đoạn nhạc. Đến [bài 168](http://localhost:3100/learn/168), thử chơi trọn bài ở chế độ Biểu diễn.
- Trong [thư viện](http://localhost:3100/library), chọn **Chọn làm mục tiêu**, chọn bài bổ trợ và ô đầu, ô cuối. Với nhạc tự nhập, tự chọn kỹ năng. Mở [Gia sư](http://localhost:3100/tutor) để luyện đoạn này. Nếu đã chọn thủ công một kỹ năng cho hôm nay, chuyển về tự động để dùng bài bổ trợ.
- Local mặc định dùng `COURSE_RELEASE=9`. Compose production vẫn mặc định bản 2. Đặt biến này trong môi trường và khởi động lại hoặc tạo lại container để chọn phiên bản. Bản 1 và 2 gồm 24 bài, bản 3–8 lần lượt mở đến bài 44, 68, 92, 112, 144 và 168. Bản 9 thêm 20 bài [Tiết tấu](docs/plans/11-tiet-tau.md), mã 169–188, đặt ngay sau bài 44. Đổi phiên bản giữ nguyên lịch sử SQLite. Mục tiêu cần bài chưa mở sẽ tạm ẩn. Biến này chỉ giới hạn giáo trình, thư viện vẫn có 61 bản.

## Thử YDP-105

1. Bật đàn, cắm đầu USB-B vào USB TO HOST, đầu USB-C vào máy. Chọn **Phòng đàn** sau đăng nhập. Chọn **Kết nối đàn** và cấp quyền MIDI. Nếu có nhiều cổng, chọn cổng của đàn. Các lần sau, kể cả khi tải lại trang, ứng dụng tự nối lại cổng này nếu trình duyệt còn giữ quyền.
2. Tìm Đô giữa C4, nhấn và nhả 30 lần, thử 5 hợp âm ba phím và 5 lần đạp rồi nhả pedal phải. Xem nốt, lực nhấn, số lượt và trạng thái pedal. Trang chỉ quan sát tín hiệu, hãy nghe loa đàn.
3. Chọn **Thử micro** nếu muốn. Nói thử, quan sát thanh âm lượng. Dừng thủ công hoặc chờ 10 giây. Tải báo cáo JSON trước khi đổi cổng, rút cáp hay đặt lại. Ghi thêm loại cáp và phiên bản hệ điều hành thực tế.
4. Rút cáp, cắm lại và kiểm tra mỗi lần bấm chỉ ghi một lượt. Khi không thấy thiết bị, kiểm tra quyền MIDI, cáp dữ liệu và cổng đang chọn.
5. Trên iPad dùng URL HTTPS đã triển khai với trình duyệt hỗ trợ Web MIDI. Địa chỉ localhost của máy tính chỉ dùng được ngay trên máy đó. Chưa có xác nhận phần cứng iPad. Nếu OAuth hoặc MIDI không hoạt động, ghi rõ trình duyệt và bước lỗi để đánh giá cầu nối.

## Chơi tự do

Sau khi đăng nhập, vào [phòng đàn](http://localhost:3100/setup) và chọn **Chơi tự do**. Hai chế độ dùng chung cổng MIDI.

- **Đàn thật** — Dùng loa YDP-105. Tiếng web mặc định tắt. Nhấn phím để thấy màu vàng và lực nhấn. Giữ pedal phải khi nhả phím để thấy nốt ngân màu xanh. Nhả pedal để kết thúc. CC64 được đọc theo hai trạng thái.
- **Không có đàn** — Chọn Tiếng web để nghe âm tổng hợp khi chạm phím. Dùng nhiều ngón hoặc lướt tay trên màn hình. Trên máy tính, dùng Tab chọn bàn phím, mũi tên trái/phải chọn nốt rồi giữ phím cách. Phóng to chuyển từ 88 phím A0–C8 sang C3–C5.
- **Giữ nhịp** — Thử 60 BPM ở 4/4. Mỗi giây có một phách, mỗi ô có bốn phách. Nghe một ô đếm vào. Khi ô 1 bắt đầu, thử bấm Đô giữa đúng phách 1. Tùy chọn nhấn phách đầu giúp nhận ra đầu ô nhịp. Đổi số chỉ nhịp sẽ dừng và trở về đầu.
- **Hiệu chỉnh** — Khi đã qua đếm vào, chạm Gõ theo nhịp 8 lần trên 8 phách khác nhau. Trung vị có dấu được lưu trong localStorage theo cổng MIDI hoặc đàn mô phỏng trên trình duyệt hiện tại. Có thể gõ lại để thay kết quả. Số đo phản ánh cả cách người học gõ và đường âm thanh. Chưa dùng để chấm bài.
- **Gián đoạn** — Khi mất cổng hoặc ẩn trang, ứng dụng giải phóng phím và dừng máy đếm. Nhả phím và pedal, kiểm tra cổng, chọn Tiếp tục nhận phím rồi bật nhịp lại. Không tự phát âm thanh khi quay lại.
- **Đo phản hồi** — Trong Thiết lập, chơi đàn rồi tải báo cáo. P50 và P95 tính theo tối đa 512 sự kiện MIDI gần nhất từ lúc xử lý đến callback khung hình sau khi vẽ. Không dùng số này để suy ra độ trễ của đàn, cáp hay loa.

## Kiểm thử

- `pnpm check` kiểm tra TypeScript, Biome, định dạng DESIGN.md, màu theme, chủ sở hữu và sự kiện MIDI.
- `pnpm test:learn` kiểm tra gia sư với Gemini và mic mô phỏng, thư viện, nhập nhạc, lưu đoạn A–B và bài 01, 07, 24, 113, 168 cùng 61 khuông trên cổng 3199, dùng SQLite tạm và bộ nhớ đệm pnpm sau khi cài phụ thuộc. Cần Chrome và WebKit của Playwright.
- `pnpm test:practice` thử phòng luyện tại localhost bằng Chrome với MIDI mô phỏng. Đặt `PRACTICE_BROWSER=webkit` để chạy bằng WebKit. Bài thử chặn yêu cầu ghi lượt để tránh đưa dữ liệu thử vào lịch sử cá nhân.
- `pnpm test:english` khi dev đang mở. Duyệt các trang bằng tiếng Anh, báo lỗi nếu còn chữ tiếng Việt, tràn ngang hoặc nút chồng nhau ở 4 kích thước.
- `pnpm smoke` trong terminal thứ hai khi dev đang mở. Dùng Chrome đã cài, tài khoản local, MIDI và micro giả lập. Ảnh 4 kích thước lưu ở test-results. Có thể dùng Chromium qua `pnpm exec playwright install chromium` rồi `CHROME_CHANNEL=chromium pnpm smoke`.
- `pnpm exec playwright install webkit` rồi `pnpm test:touch` để kiểm tra thao tác chạm và xoay màn hình trên WebKit khi local đang chạy.
- `pnpm test:clock` dùng Chrome tắt tiếng trong 10 phút. Kiểm tra số phách và sai lệch lịch Web Audio, không đo âm phát từ loa.
- `pnpm build` tạo bản Next.js standalone. Docker đóng gói thêm static và migration. `pnpm migrate` chạy trên DATABASE_PATH của tiến trình, mặc định data/aria.db. Ứng dụng tự áp dụng migration khi mở DB.

Để thử riêng image production trên máy có Docker, chạy `docker build -t aria-piano:phase08-test .` rồi `sh scripts/docker-smoke.sh`. Bài thử dùng khóa giả, kiểm tra URL chuyển hướng Google, HTTP, lưu SQLite qua restart, phục hồi sang volume mới và dọn container, volume thử. Không cần tạo npm_network để chạy bài thử này.

## Production trên VPS

Xem [các mục còn thiếu theo tám phase](docs/plans/kiem-tra-production.md).

Trên VPS, sau khi cấu hình `.env.production`, chạy `make deploy`. Chạy `make` để xem các lệnh khác. Làm theo [hướng dẫn triển khai, cập nhật và phục hồi](docs/van-hanh.md) và [biên bản Phase 08](docs/plans/08-van-hanh.md). Dùng một instance, volume SQLite tại `/data`, Google OAuth và mạng ngoài `npm_network`. Chỉ nâng cấp sau khi đã thử phục hồi vào volume khác. Khoá sao lưu được cấp riêng cho lệnh vận hành.

## Tập bài Bình minh

1. Sau khi đăng nhập, mở **Luyện tập** hoặc [phòng luyện](http://localhost:3100/practice/binh-minh). Chọn **Kết nối đàn** nếu dùng USB. Nếu chưa có đàn, chạm phím trên màn hình và bật **Tiếng web**. Trên YDP-105, tắt tiếng web khi đã nghe loa đàn.
2. Chọn **Nghe mẫu** để nghe cả hai tay. Chọn **Chờ đúng nốt** và **Tay phải** để tập theo từng nhóm. Chọn **Chờ nốt theo nhịp** để quen nốt dài, nốt ngắn: vạch chạy theo BPM, dừng ở từng nốt và chạy tiếp khi bạn nhấn đúng. Chữ P chỉ tay phải, T chỉ tay trái. Số sau chữ là ngón gợi ý, từ ngón cái số 1 đến ngón út số 5.
3. Trong **Tùy chỉnh**, chọn ô đầu A và ô cuối B. Chọn cùng một ô để tập riêng. Khi lặp, ứng dụng tính từng lượt độc lập. Mở bảng sẽ tạm dừng. Đổi đoạn, tay, phần đệm hoặc chế độ sẽ bắt đầu lượt mới.
4. Chọn **Theo nhịp** ở 40 BPM rồi tăng dần đến 80 BPM. Chờ hai tiếng đếm trước khi vào bài. Chọn **Biểu diễn** khi muốn tự đọc khuông. Xem kết quả dưới bàn phím và chọn ô có nhiều lỗi nhất để tập lại.
5. Lựa chọn hiển thị được giữ trên trình duyệt. SQLite lưu thông số và kết quả từng lượt đã chấm. Khi mất mạng, giữ dữ liệu trình duyệt và mở lại phòng bằng đúng tài khoản để đồng bộ.

## Giới hạn hiện tại

Giáo trình có tám chương, trong đó chương 3–8 đang thử nghiệm. Gia sư dùng được khi chưa cấu hình Gemini. Cầu nối iPad là phương án dự phòng sau kiểm tra thiết bị. Xem [Phase 01](docs/plans/01-nen-tang.md), [Phase 02](docs/plans/02-dan.md), [Phase 03](docs/plans/03-luyen-tap.md), [Phase 04](docs/plans/04-giao-trinh.md), [Phase 05](docs/plans/05-thu-vien.md), [Phase 06](docs/plans/06-gia-su.md) và [Phase 07](docs/plans/07-noi-dung.md).

## Tập một bản nhạc riêng

1. Mở [Thư viện](http://localhost:3100/library). Nếu mới tập, chọn nhanh **Quen thuộc** rồi thử **Hot Cross Buns** hoặc **Twinkle, Twinkle, Little Star**. Nhạc phim và game còn bản quyền không có sẵn, hãy nhập tệp bạn được phép sử dụng. Mở **Nguồn và kỹ năng cần có** để xem kỹ thuật và xuất xứ của bản phối.
2. Chọn **Nhập bản nhạc** rồi **Chọn tệp**. Dùng tệp bạn có quyền sử dụng. Chọn **Nghe thử** để nghe tối đa 12 giây từ nốt đầu. Có thể hủy trước khi lưu.
3. Với MIDI, chọn phần piano và bỏ qua phần nhạc cụ khác. Kênh trống số 10 được loại tự động. Nếu hai tay cùng một track, giữ **Chưa phân tay** và luyện **Hai tay**. Với MusicXML, kiểm tra từng khuông trước khi gán tay.
4. Khuông MIDI được ước lượng. Thử 1/8 cho nhịp đơn giản hoặc 1/16, 1/32 nếu có nhiều nốt nhanh. Lựa chọn này chỉ đổi cách viết khuông. Máy vẫn phát và chấm theo thời điểm gốc.
5. Đặt tên và phân loại, xác nhận quyền sử dụng rồi chọn **Lưu và mở phòng luyện**. Trong **Tùy chỉnh**, đặt A và B cùng một ô. Chọn **Chờ đúng nốt** và **Bắt đầu**. Khi đã quen, thử **Theo nhịp**. Mở lại đoạn gần nhất từ trang chủ hoặc **Của tôi**. Mục nguồn cho phép tải lại bản gốc.

Nhận MIDI loại 0/1 dùng PPQ và MusicXML score-partwise UTF-8 không DTD. Giới hạn mỗi tệp là 2 MB, 4.096 nốt, 256 ô sau khi trải dấu lặp và 30 phút. Với .mxl, hãy xuất lại thành .musicxml không nén. Khuông dựng lại có thể thiếu sắc thái, trang trí và pedal XML. Nếu không dựng được khuông, dùng nốt rơi. Không hỗ trợ khung thay đổi, nhảy đoạn hoặc nốt hoa mỹ. Tệp riêng nằm trong SQLite cùng lịch sử nên cần bảo vệ cả bản sao lưu.

## Tập với gia sư

1. Mở [Gia sư](http://localhost:3100/tutor). Chọn 15, 30, 45 hoặc 60 phút. Để **Tự điều chỉnh** hoặc chọn bài cần tập. Thời lượng là gợi ý phân bổ, bạn có thể dừng bất kỳ lúc nào.
2. Chọn **Mở bài**. Khi trở lại, đánh dấu **Đã xong** hoặc **Bỏ qua**. Dùng **Mở lại** để đổi lựa chọn. Kế hoạch cập nhật theo kết quả đã đồng bộ, giữ các mục đã đánh dấu trong ngày.
3. Đánh dấu yêu thích một bản vừa sức trong thư viện. Tập ít nhất 8 nốt ở chế độ Theo nhịp. Giữ cùng nguồn phím, tay, đoạn, hiển thị và tốc độ trong hai lượt. Khi có đề xuất, mở bài từ mục **Tác phẩm** để thử tốc độ hoặc đoạn lặp mới.
4. Mục **Tại máy** có ví dụ và cách sửa lỗi. Muốn điều khiển khi đang luyện, mở **Lệnh gia sư**. Thử nhập “lặp ô 1 đến ô 2”, “đặt 60 BPM”, “chọn tay phải” hoặc “bật đếm nhịp”. Xác nhận rồi nhấn **Bắt đầu**. Lệnh đếm nhịp chuyển sang Theo nhịp với hai phách dẫn.

### Bật Gemini tùy chọn

Mặc định cả hai dịch vụ đều tắt. Dùng dự án chưa bật thanh toán. Đối chiếu [bảng giá](https://ai.google.dev/gemini-api/docs/pricing) và [hạn mức theo dự án](https://ai.google.dev/gemini-api/docs/rate-limits) trong Google AI Studio trước khi bật từng model. Aria không truy vấn được trạng thái thanh toán của dự án. Cờ xác nhận do chủ máy tự đặt.

- Điền `GEMINI_API_KEY` ở máy chủ trong `.env.local` hoặc tệp môi trường production được Compose sử dụng. Không dùng tiền tố NEXT_PUBLIC. Không gửi khóa qua chat.
- Đặt `GEMINI_FREE_CONFIRMED=true` sau khi kiểm tra. Chỉ điền model đã xác minh vào `GEMINI_CHAT_MODEL` hoặc `GEMINI_LIVE_MODEL`. Hai ví dụ trong tệp mẫu là `gemini-3.5-flash-lite` và `gemini-4-live`. Xóa tên model để tắt riêng tính năng đó. Khởi động lại ứng dụng sau khi thay đổi.
- Tại **Chat**, đọc điều khoản, nhập câu hỏi ngắn rồi chọn **Đồng ý và hỏi Gemini**. Đồng ý một lần dùng chung cho Chat và Live trên trình duyệt đó. Rút lại trong tab Chat. Tại **Live**, chọn **Bật mic**. Trong bài học, mở **Hướng dẫn → Gia sư → Hướng dẫn cùng Live** để Gemini dẫn từng bước, chỉ phím, chỉ nút và phát mẫu. Dùng HTTPS hoặc localhost. Mic có thể thu tiếng đàn và người xung quanh. Tắt bằng **Tắt mic** hoặc rời tab.
- Aria giới hạn mỗi 24 giờ ở 20 lượt Chat và 100 lần cấp phiên Live, mỗi phiên tối đa 10 phút. Yêu cầu gửi tới Google gặp lỗi vẫn tính vào hạn mức nội bộ. Khi hết lượt, chuyển về **Tại máy**. Không tự chuyển model hoặc gói dịch vụ.
- Google có thể sử dụng dữ liệu gói miễn phí để cải thiện sản phẩm và cho người đánh giá xem xét. Xem [điều khoản sử dụng](https://ai.google.dev/gemini-api/terms). Tránh mọi dữ liệu riêng tư trong câu hỏi và âm thanh.
