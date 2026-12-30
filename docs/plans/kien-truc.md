# Thiết kế kỹ thuật đề xuất

[Quay lại kế hoạch tổng thể](README.md)

## Một lần nhấn phím đi qua hệ thống thế nào?

1. Trình duyệt nhận MIDI, đánh dấu thời điểm bằng đồng hồ cục bộ và chuyển thành sự kiện chuẩn. Bộ chấm và giao diện cùng đọc sự kiện này.
2. Bộ chấm so với bản nhạc đã nạp. Canvas cập nhật phím ở khung tiếp theo. Nhịp và âm mẫu dùng đồng hồ Web Audio. Không gọi mạng trên đường xử lý phím khi cắm trực tiếp.
3. Cuối lượt, ứng dụng gửi kết quả có mã duy nhất tới Next.js qua HTTPS. Máy chủ ghi kết quả và cập nhật kỹ năng trong một giao dịch SQLite. Lỗi mạng giữ bản chờ theo tài khoản trong IndexedDB, thử lại khi đăng nhập đúng tài khoản.
4. Gia sư nhận chỉ số tổng hợp khi được bật. Bài nhạc gốc, thao tác phím thô và âm thanh mic có chính sách riêng ở [06](06-gia-su.md).

## Tổ chức mã nguồn dự kiến

| Vị trí | Trách nhiệm |
|---|---|
| src/app | App Router, bố cục, trang song ngữ và route handlers |
| src/components/ui, src/components/piano | shadcn/ui, phím đàn, nốt rơi, khuông và thanh điều khiển |
| src/lib/music | Dòng thời gian, nhịp, ánh xạ khuông, ghép nốt và tính điểm thuần TypeScript |
| src/lib/devices | Web MIDI, cầu nối, Web Audio, đồng hồ và hiệu chỉnh |
| src/features | Học, luyện, thư viện, thống kê và gia sư |
| src/server | Xác thực, Drizzle, lưu file, nhập liệu, Gemini và phiên ghép thiết bị |
| content, drizzle, tests | Giáo trình có phiên bản, migration, mẫu mô phỏng, kiểm thử trình duyệt |
| deploy | Dockerfile, Compose, hướng dẫn cấu hình, sao lưu và khôi phục |

Ưu tiên một tiến trình Next.js trên Node.js. Nếu cần cầu nối, thêm dịch vụ WebSocket nội bộ có xác thực sau NPM. Chỉ tải Web MIDI, Canvas và thư viện khuông phía client ở trang dùng chúng.

## Đăng nhập cá nhân

**Chọn Better Auth** vì dự án mới đã có SQLite và cần thu hồi từng phiên trên nhiều thiết bị. [Nhóm Auth.js](https://github.com/nextauthjs/next-auth#readme) khuyên dự án mới dùng Better Auth. Dùng [Google provider](https://www.better-auth.com/docs/authentication/google) và [Drizzle adapter](https://www.better-auth.com/docs/adapters/drizzle). Sinh schema từ cấu hình đã khóa phiên bản, rà soát và đưa vào cùng luồng migration Drizzle.

Production chỉ bật Google. Local/test trên loopback cho phép thêm tài khoản mật khẩu được tạo qua pnpm seed với SQLite riêng. Kiểm tra email đã xác minh thuộc danh sách ALLOWED_EMAIL trước khi tạo người dùng. Mỗi người học có một hàng owner_profile, duy nhất theo người và theo Google sub, kiểm tra Google sub qua accountId của provider Google trước khi cấp quyền. Từ chối liên kết tự động tài khoản khác cùng email. Không cấp quyền nếu thiếu cấu hình hoặc danh tính không khớp. Mỗi API riêng kiểm tra phiên và chủ sở hữu phía server.

## Mô hình dữ liệu SQLite

Mỗi bảng có khóa chính id trừ khi ghi khóa ghép. Dùng khóa ngoại, thời gian UTC, múi giờ người học cho lịch ngày. Kiểm tra quyền sở hữu ở máy chủ.

| Bảng | Trường chính và ràng buộc |
|---|---|
| user, session, account, verification | [Better Auth quản lý](https://www.better-auth.com/docs/concepts/database). Khóa ngoại user_id trong bảng học tập tham chiếu user.id |
| owner_profile | Mỗi người học một hàng, user_id duy nhất, Google sub đã ghim và timezone. Khởi tạo nguyên tử trước khi mở quyền truy cập |
| devices | user_id, tên hiển thị, loại kết nối, offset_ms, tùy chọn âm thanh và hiển thị |
| skills, lessons | Mã ổn định, chương, thứ tự, phiên bản, mục tiêu, nội dung đã kiểm tra |
| lesson_prerequisites, lesson_skills | Khóa ghép lesson_id với prerequisite_id hoặc skill_id. Kiểm tra chu trình lúc xuất bản |
| pieces, arrangements | Tên, nguồn, quyền sử dụng, owner_id cho file riêng. Bản phối có piece_id, cấp độ, version, fingerprint, đường dẫn dữ liệu đã chuẩn hóa |
| exercises | lesson_id, arrangement_id, skill_id, đoạn, tay, chế độ, tiêu chí đạt |
| attempts | user_id, client_attempt_id duy nhất theo người dùng, arrangement_id, version, exercise_id tùy chọn, BPM, đoạn, chế độ, chỉ số, thời điểm |
| lesson_progress, skill_state | Khóa ghép người học với bài hoặc kỹ năng, trạng thái, bằng chứng, next_review_at |
| daily_plans, plan_items | Một kế hoạch mỗi người mỗi ngày, các mục có thứ tự, thời lượng, lý do và trạng thái |
| ai_usage | user_id, loại tác vụ, model, ngày, lượng dùng nếu có, trạng thái. Không lưu hội thoại mặc định |

Lập chỉ mục cho lịch sử theo người và ngày, lịch ôn đến hạn, fingerprint theo chủ sở hữu. Giữ bản phối đã có lịch sử theo phiên bản. Không ghi đè kết quả cũ khi cập nhật giáo trình.

## Hợp đồng giữa các phần

- Bản phối có độ phân giải tick, bản đồ tempo và số chỉ nhịp, ô nhịp, danh sách sự kiện. Mỗi nốt có id, pitch MIDI, tick bắt đầu và kết thúc, tay nếu biết, ngón nếu có, liên kết ký hiệu và lần lặp. Mỗi bộ hiển thị dùng cùng vị trí phát.
- Sự kiện đàn gồm nguồn, số thứ tự, thời gian đơn điệu, kênh, loại, số phím hoặc controller và giá trị. Cầu nối phải đổi về đồng hồ bên nhận trước khi chấm.
- GET /api/today trả bài được đề xuất và lý do. GET /api/arrangements/{id} trả bản phối đúng phiên bản sau kiểm tra quyền.
- POST /api/attempts nhận mã lượt, phiên bản, thông số tập và số liệu. Gửi trùng trả kết quả đã có. Cùng mã nhưng nội dung khác trả 409. Máy chủ kiểm tra miền giá trị trước khi cập nhật kỹ năng.
- POST /api/imports nhận tệp và trả bản xem trước hoặc lỗi có vị trí. POST /api/imports/{id}/confirm lưu lựa chọn track và bản phối.
- POST /api/tutor/chat và POST /api/tutor/live-token yêu cầu phiên hợp lệ, kiểm tra nguồn yêu cầu và hạn mức. POST /api/bridge/pair chỉ dùng khi cần cầu nối.
- Quy ước lỗi gồm mã, thông báo tiếng Việt và hành động thử lại. Phân biệt chưa đăng nhập, sai quyền, dữ liệu lỗi, quá hạn mức và mất dịch vụ. Không trả lỗi thô chứa bí mật.

## Triển khai giáo trình Phase 04

Nội dung, kỹ năng, điều kiện nền và bài tập được quản lý phiên bản trong `src/lib/learn/course.ts`. Bảng SQLite `learning_events` ghi từng bước bất biến. Tiến độ là kết quả tổng hợp theo tài khoản và phiên bản từ các bước này. Bảng `attempts` tiếp tục chứa lượt trong phòng luyện. Bằng chứng tự đánh giá tách riêng với tín hiệu phím. Trạng thái kỹ năng thích ứng và lịch ôn thuộc Phase 06.

- `GET /api/today` trả mã bài, bước, lý do và số bài hoàn thành.
- `GET /api/learning` trả lịch sử theo chủ tài khoản. `POST /api/learning` kiểm tra phiên, phân vùng đồng bộ, mã bài, phiên bản, bước và kết quả. Mã lượt là UUID duy nhất trong từng tài khoản. Lượt ngoại tuyến giữ thời điểm tạo tại máy học, do đó cần đồng hồ thiết bị chính xác.

## Thư viện Phase 05

- Migration `0003_library` lưu mỗi bản riêng trong một hàng `arrangements`, gồm tệp gốc dạng BLOB, SHA-256, tên tệp, phiên bản bộ đọc và bản phối chuẩn dạng JSON. Chỉ mục duy nhất theo chủ sở hữu và fingerprint chống nhập trùng kể cả khi xác nhận đồng thời. 32 bản gắn với giáo trình lấy từ `src/lib/library/catalog.ts`. 29 bài quen thuộc, cổ điển và điện ảnh nguyên bản lấy từ `src/lib/library/songs.ts`, chỉ nạp phía máy chủ và không ảnh hưởng ánh xạ giáo trình.
- `POST /api/imports` đọc luồng nhị phân có giới hạn. Tên và lựa chọn nằm trong X-Filename và X-Options đã mã hóa URL. X-Practice-Scope ràng buộc yêu cầu với người đang đăng nhập. Xem trước chỉ dùng bộ nhớ. Khi xác nhận, gửi lại cùng tệp, kiểm tra lại nội dung, fingerprint và quyền sử dụng trước khi ghi. Hủy không tạo tệp tạm.
- `GET /api/arrangements/{id}` trả bản phối. Thêm `?original=1` để tải tệp riêng dưới dạng đính kèm. Mọi lần đọc đều kiểm tra phiên và chủ sở hữu. Khuông dựng từ trường nhạc đã kiểm tra. XML gốc không đưa vào DOM.
- `POST /api/library` cập nhật yêu thích hoặc thiết lập tập trong `library_settings`. Trang chủ chọn đoạn gần nhất từ thiết lập và lượt đã lưu. API lượt tập đối chiếu mã, phiên bản và số nốt của đoạn theo bản phối phía máy chủ.
- Timeline chuẩn 480 tick mỗi nốt đen. Tick phát và chấm giữ nguyên độ chính xác khi quy đổi. Khuông MIDI dùng displayTick riêng. Các bè trùng cao độ cùng lúc chỉ yêu cầu một lần bấm phím.

## Gia sư Phase 06

- Migration `0004_tutor` tạo `daily_plans` theo chủ sở hữu và ngày địa phương. Lưu thời lượng, kỹ năng đã chọn và nội dung từng mục đã đánh dấu. `GET /api/tutor/plan` dựng lại phần còn lại từ kết quả đã đồng bộ. `POST` nhận thay đổi và dựng lại mục cần lưu ở máy chủ. Trang làm mới khi mở hoặc quay lại.
- Bộ gợi ý dùng tối đa 100 lượt mới nhất của bản phù hợp. So sánh trong cùng phiên bản, chế độ, tay, nguồn phím, đoạn, phần đệm và gợi ý hiển thị, chênh tốc độ tối đa 5%. Lưu trung vị độ lệch giữa lần bấm đúng đầu tiên của hai bè T và P có cùng tick. Trường này tùy chọn để lịch sử cũ vẫn hợp lệ. MIDI không xác nhận tay thật.
- `POST /api/tutor/chat` và `POST /api/tutor/live-token` kiểm tra phiên, chủ sở hữu, Origin, X-Practice-Scope và đồng ý. `ai_usage` chỉ lưu người dùng, tác vụ, model và thời điểm. Giao dịch SQLite giới hạn theo cửa sổ 24 giờ. Khoảng chờ là 5 giây cho Chat, 2 giây cho Live. Tối đa 20 lượt Chat và 100 phiên Live.
- Chat gửi một câu hỏi, mục tiêu bài kỹ thuật và số liệu tổng hợp nếu có. Live dùng [token ngắn hạn](https://ai.google.dev/gemini-api/docs/ephemeral-tokens) một lần cho BidiGenerateContent, 60 giây để mở và 600 giây đến hạn. Trình duyệt tự ngắt khi hết thời gian. AudioWorklet chuyển PCM16 mono 16 kHz tới Google, âm trả về phát ở 24 kHz. Trong phòng luyện, lệnh dựa trên bản chép lời đầu vào, kiểm tra tại máy rồi yêu cầu xác nhận khi đang dừng. Trong bài học, máy chủ khai báo ba công cụ `point_at`, `play_sample`, `propose` theo loại bài tập trong token. Trình duyệt kiểm tra lại tên và tham số trước khi thực hiện, trả kết quả qua `toolResponse`, gửi trạng thái đã chấm bằng `realtimeInput.text`. Không cần WebMCP vì mô hình nằm trong ứng dụng. Không ghi âm hay lưu bản chép lời. Đồng ý được nhớ trong localStorage theo tài khoản.
- `MidiProvider` trong layout giữ `MIDIAccess` và cổng đang chọn khi chuyển trang. `usePiano` của từng trang chỉ gắn và gỡ `onmidimessage`, không đóng cổng. Chuyển trang bằng router để không ngắt giữa chừng. Khi tải lại, `aria.midi` trong localStorage giữ mã cổng và chỉ mở lại nếu Permissions API trả `granted`.

## Giáo trình và mục tiêu Phase 07

`COURSE_RELEASE` chọn tập bài khả dụng. Các bản đọc chung lịch sử theo mã bài và phiên bản. `units.ts` cung cấp bài kỹ thuật, `repertoire.ts` ánh xạ bài và đoạn nhạc, `advanced.ts` tạo bài áp dụng từ bản phối. Dùng chung nốt đích cho khuông, âm mẫu và bộ chấm.

`POST /api/library` nhận `{goal: {piece, lesson, a, b}}` hoặc `{goal: null}` để bỏ mục tiêu. Server xác thực phiên, phạm vi tài khoản, bản phối, bài đang mở và đoạn có nốt. Bảng `music_goal` giữ một mục tiêu mỗi tài khoản kèm phiên bản bản phối. Gia sư chỉ dùng mục tiêu còn hợp lệ, giữ lựa chọn kỹ năng thủ công và các mục đã chốt trong ngày. `/practice/[id]?a=1&b=2` mở đoạn theo số ô tính từ 1. `?full=1` mở toàn bản ở chế độ biểu diễn.

## Vận hành Phase 08

Khi APP_ENV là production, instrumentation trên Node kiểm tra cấu hình HTTPS và Google, dung lượng, mở DB, chạy migration và thử giao dịch ghi trước khi phục vụ. Health công khai chỉ đọc các bảng bắt buộc, kiểm tra chỗ trống và trả `{ok: boolean}` với HTTP 200 hoặc 503. Không gọi Gemini.

CLI Node 24 trong image sử dụng SQLite Online Backup. Bản sao gồm cả blob gốc. Manifest chứa số bản ghi từng bảng, migration hiện tại, phiên bản công cụ, thời gian, IV và SHA-256. AES-256-GCM xác thực cả manifest và dữ liệu. Chỉ sau khi xác thực, so SHA-256, chạy integrity_check, foreign_key_check và so số lượng mới tạo liên kết tới DB đích trống trên cùng volume. Khóa sao lưu không thuộc cấu hình web. Xem [quy trình vận hành](../van-hanh.md).

## Gia sư tương tác Phase 09

`Guide` mở Sheet chứa hai tab. `LessonCoach` dùng lại `usePiano` của bài tập hoặc khởi tạo mô phỏng khi xem trước. `Trial` nhận sự kiện cục bộ, chỉ lưu trạng thái trong bộ nhớ. Hàm `groups` ghép các nốt cùng tick từ `targets`. Phần nghe mẫu dùng Web Audio theo tick và thời lượng đã soạn. Không thay bộ lập lịch hay quy tắc chấm lượt chính.

`POST /api/tutor/live-token` vẫn nhận `{consent:true}`. Khi mở từ Gia sư trong bài, trường tùy chọn `lessonContext` chỉ gồm mã bài, số bài tập (1 hoặc 2), chỉ số nhóm từ 0 và số lỗi giới hạn 99. Server xác thực chủ, nguồn, phạm vi, dữ liệu, bài đang mở và chỉ số nhóm trước khi tính lượt. Server tự lấy lời hướng dẫn từ giáo trình, không nhận prompt tùy ý. Âm mic gửi trực tiếp như Phase 06. Sau mỗi bước, trình duyệt gửi trạng thái đã chấm bằng chữ. Công cụ chỉ điều khiển lượt tập thử.

Trợ lý nổi gửi `{consent:true, assistant:true}`. `GET /api/tutor/screen` trả phạm vi tài khoản và trạng thái Live. `POST` nhận đường dẫn trong danh sách cho phép, đoạn, ô hiện tại, bước bài học, vị trí tick, tay, nốt đang chờ, phím nhầm, phím giữ và quyền đọc nốt, rồi trả mô tả do máy chủ dựng. `useReportScreen` gom ô nhịp, bước, trạng thái phát và phím đang giữ từ các trang. `useReportPosition` đăng ký hàm đọc vị trí, chỉ chạy khi trợ lý hỏi nên không vẽ lại lúc chơi.
