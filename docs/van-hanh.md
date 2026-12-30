# Vận hành Aria Piano trên VPS

[README](../README.md) · [Nghiệm thu Phase 08](plans/08-van-hanh.md)

## Chuẩn bị

Chạy từ thư mục repo trên VPS Linux có Docker Compose. Local vẫn dùng `pnpm dev`. Dùng cùng tên project Compose qua các lần cập nhật để giữ đúng volume. Chỉ chạy một instance ghi SQLite trên đĩa cục bộ. Tệp nhạc gốc ở trong bảng `arrangements`.

1. Kiểm tra DNS của tên miền trỏ đúng VPS, dung lượng bằng `df -h`, mạng và container Nginx Proxy Manager bằng `docker network inspect npm_network`. Kiểm tra alias `learning-piano` chưa bị dịch vụ khác dùng. Dự trù chỗ cho DB, WAL, bản tạm, kho lưu và volume phục hồi. Ứng dụng cần tối thiểu 64 MiB trống trên /data.
2. Lần đầu, sao chép `.env.production.example` thành `.env.production` với quyền 600. Không ghi đè tệp hiện có. Điền `BETTER_AUTH_URL` là origin HTTPS không có dấu / cuối, `BETTER_AUTH_SECRET` tạo bằng `openssl rand -hex 32`, `ALLOWED_EMAIL` và hai thông số Google. `ALLOWED_EMAIL` nhận nhiều email cách nhau bằng dấu phẩy. Để thêm hoặc bớt người học, sửa biến này rồi tạo lại container. Người bị bỏ khỏi danh sách mất quyền ngay, dữ liệu vẫn được giữ. Giữ bản bảo mật riêng của cấu hình và khóa. Không đưa mật khẩu local lên VPS. Để Gemini tắt đến khi xác nhận riêng hạn mức và model.
3. Trong Google Cloud, đăng ký Web OAuth với callback dạng `https://piano.example.com/api/auth/callback/google`, thay bằng tên miền thật. Email cần được xác minh. Ứng dụng ghim Google sub khi đăng nhập lần đầu. Đổi email trong cấu hình không chuyển quyền chủ sở hữu.
4. Trong NPM, đặt Proxy Host tới HTTP `learning-piano:3000`, giữ Host và X-Forwarded-Proto gốc. Cấp chứng chỉ, ép HTTPS và bật Websockets Support. Đặt `client_max_body_size 2m;` và `proxy_read_timeout 240s;` trong Advanced nếu chưa có. Không cache đường dẫn riêng. Live dùng kết nối trực tiếp từ trình duyệt. Không mở cổng host, không thêm cầu nối MIDI.
5. `make deploy` tự làm bước này. Khi chạy thủ công, trước khi build, điền `PIANO_REVISION` bằng commit đầy đủ đã kiểm thử và `PIANO_IMAGE` bằng tag mới duy nhất, ví dụ `aria-piano:git-<commit>`. Lưu ID bất biến, commit, phiên bản giáo trình, cấu hình và volume của từng lần phát hành. Giữ image cũ. Không dùng lại tag cho bản khác.

## Triển khai bằng Makefile

Chạy trên VPS, từ thư mục repo, sau khi hoàn thành bước 1–4 ở trên. Cần Git, Make, Docker Compose, OpenSSL và curl. Điền thêm `BACKUP_DIR` và `BACKUP_KEY_FILE` trong `.env.production` trước lần nâng cấp đầu tiên. Cách tạo khóa và quyền thư mục ở phần [sao lưu](#sao-lưu-và-chạy-thử-migration).

```sh
git pull --ff-only
make preflight
make deploy
```

| Lệnh | Việc thực hiện |
|---|---|
| `make deploy` | Build image theo commit, smoke, dừng ứng dụng, sao lưu, thử migration trên bản sao, đối chiếu số bản ghi rồi chuyển bản mới. Bỏ qua sao lưu khi cài mới hoặc khi image không đổi. |
| `make backup` | Dừng ngắn, tạo bản sao mã hóa rồi mở lại. |
| `make releases` | Xem các lần nâng cấp và mã `STAMP`. |
| `make rollback STAMP=...` | Lưu dữ liệu mới nhất, phục hồi bản sao trước nâng cấp vào volume mới và chạy image cũ. Phải gõ lại `STAMP` để xác nhận. |
| `make status`, `make logs`, `make health` | Xem container, nhật ký và `/api/health` qua HTTPS. |

- Ứng dụng ngừng phục vụ từ lúc sao lưu đến khi bản mới khỏe. Nếu sao lưu hoặc thử migration lỗi, script mở lại container cũ. Khi bản mới đã khởi chạy mà không khỏe, script dừng lại và in lệnh quay lui vì DB có thể đã đổi schema.
- `make deploy` từ chối chạy khi còn thay đổi chưa commit. Script tự ghi `PIANO_IMAGE` và `PIANO_REVISION` vào `.env.production`. Khi quay lui, script ghi thêm `RESTORE_VOLUME` và `COMPOSE_FILE`. Giữ hai dòng này để lần sau vẫn dùng đúng volume.
- Nếu image của container đã bị xóa vì build lại cùng tag, script dùng bản build lại khi nhãn commit trùng khớp. Nếu không, build lại đúng commit đó trước. Tránh build lại bằng tag của bản đang chạy.
- Lịch sử nâng cấp nằm trong `.deploy/releases.tsv`, chỉ có trên máy đó. Script không xóa image, bản sao hoặc volume dữ liệu cũ.
- Vẫn cần tự kiểm tra đăng nhập và phần học theo mục [Khởi chạy và theo dõi](#khởi-chạy-và-theo-dõi), rồi chép bản sao ra nơi lưu độc lập.

Đã thử bằng Docker Desktop với dữ liệu giả ngày 27/12/2026. Chưa chạy trên VPS và tên miền thật. Các phần dưới đây là từng bước thủ công tương ứng.

## Build và kiểm tra trước khi chuyển lưu lượng

Các lệnh bên dưới dùng cùng phiên shell. Không bật xtrace hay in toàn bộ cấu hình đã thay biến.

```sh
dc() { docker compose --env-file .env.production "$@"; }
dc config -q
dc build piano
candidate=$(dc config --images)
image=$(docker image inspect --format '{{.Id}}' "$candidate")
printf '%s\n' "$image"
sh scripts/docker-smoke.sh "$image"
```

Smoke dùng dữ liệu tạm và thông tin Google giả. Trên lần cài mới, chuyển tới bước khởi chạy. Khi nâng cấp, giữ nguyên container cũ đến khi hoàn thành sao lưu và thử migration dưới đây.

## Sao lưu và chạy thử migration

Tạo khóa 32 byte dạng 64 ký tự hex một lần bằng `openssl rand -hex 32`. Lưu riêng ngoài repo và kho lưu, có bản dự phòng an toàn. Mất khóa sẽ không giải mã được. Trên VPS, UID 1000 trong container cần đọc được tệp khóa quyền 600 và ghi được thư mục lưu quyền 700. Thay đường dẫn ví dụ bằng đường dẫn tuyệt đối do chủ máy chọn. Chỉ mount khóa vào lệnh sao lưu hoặc phục hồi.

```sh
export BACKUP_DIR=/mnt/piano-backups
export BACKUP_KEY_FILE=/etc/aria/backup.key
stamp=$(date -u +%Y%m%dT%H%M%SZ)
cid=$(dc ps -q piano)
previous=$(docker inspect --format '{{.Image}}' "$cid")
source_volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$cid")
printf '%s %s %s\n' "$previous" "$source_volume" "$stamp"
dc stop piano
sh scripts/docker-recovery.sh backup "$image" "$source_volume" "$stamp"
trial=$(docker volume create)
sh scripts/docker-recovery.sh restore "$image" "$trial" "$stamp"
```

Dừng nếu bước nào lỗi. Khi DB gốc chưa nâng cấp, `docker start "$cid"` mở lại phiên bản trước. Ghi ID `previous` cùng tên snapshot vì revision trong manifest là phiên bản công cụ tạo bản sao. Xem số lượng, mã migration và SHA-256 trong `manifest.json`. Giữ nguyên cả thư mục gồm manifest, tag và snapshot. Manifest có số lượng bản ghi dạng rõ, được xác thực khi giải mã. Chuyển bản mã hóa tới nơi lưu độc lập. Khuyến nghị giữ 7 bản ngày, 4 bản tuần và bản trước mỗi nâng cấp. Không tự động tạo lịch hoặc xóa bản cũ.

Chạy image mới trên bản sao, không nối proxy, không đưa khóa thật vào buổi thử. Chờ health thành công và so số bản ghi với manifest. Lệnh dưới đây dùng cấu hình giả nên không đăng nhập Google được.

```sh
probe=$(docker run -d --network none -v "$trial:/data" -e APP_ENV=production \
  -e BETTER_AUTH_URL=https://piano.example.test -e BETTER_AUTH_SECRET="$(openssl rand -hex 32)" \
  -e GOOGLE_CLIENT_ID=test -e GOOGLE_CLIENT_SECRET=test -e ALLOWED_EMAIL=test@example.test "$image")
docker exec "$probe" node -e 'fetch("http://127.0.0.1:3000/api/health").then(r=>process.exit(r.ok?0:1))'
docker exec "$probe" node --input-type=module -e 'import {DatabaseSync} from "node:sqlite";const db=new DatabaseSync("/data/aria.db",{readOnly:true});for(const t of ["user","learning_events","arrangements","attempts"])console.log(t,db.prepare("select count(*) as n from "+t).get().n)'
docker stop "$probe"
docker rm "$probe"
```

Nếu health chưa sẵn sàng, thử lại khi ứng dụng đã khởi động. Chỉ tiếp tục khi health đạt và số liệu khớp. Volume thử vẫn chứa dữ liệu riêng, bảo vệ và dọn sau khi xác nhận.

## Khởi chạy và theo dõi

```sh
test "$(docker image inspect --format '{{.Id}}' "$candidate")" = "$image" &&
  dc up -d --no-build --pull never --wait --wait-timeout 120 piano
dc ps
```

Kiểm tra `/api/health` trên HTTPS trả về `{"ok":true}`. Thử một cửa sổ riêng tư, đăng nhập đúng chủ, từ chối tài khoản khác, mở đoạn đã lưu, chơi một lượt và tải lại. Kiểm tra dung lượng, độ trễ, lỗi OAuth và lỗi lưu. Khi có 503, kiểm tra volume, quyền UID 1000, migration và dung lượng. Khi lỗi OAuth, đối chiếu origin, callback và cấu hình proxy. Không chia sẻ nhật ký chứa thông tin cá nhân.

Nếu MIDI im lặng, dùng Chrome hoặc Edge trên HTTPS, kiểm tra USB TO HOST, cáp dữ liệu và cổng MIDI đã chọn. Đóng ứng dụng khác đang giữ đàn, cấp lại quyền bằng nút Kết nối và thử Đô giữa trong Phòng đàn. Xác minh iPad riêng bằng thiết bị thật. Khi mất mạng, chờ trạng thái đồng bộ trước khi xóa dữ liệu trình duyệt.

## Quay lui khi phát hành lỗi

Dừng ghi. Lưu bản mới nhất bằng tên khác và giữ volume lỗi để đối chiếu các lượt phát sinh sau sao lưu. Nếu schema tương thích, dùng lại image trước với volume hiện tại. Nếu chưa chắc chắn, phục hồi snapshot trước nâng cấp sang volume mới trống. Không ghi đè DB hoặc dùng `down -v`. Dùng lại đúng bí mật OAuth và Better Auth của phiên bản đó.

```sh
export RESTORE_VOLUME=$(docker volume create)
sh scripts/docker-recovery.sh restore "$image" "$RESTORE_VOLUME" "$stamp"
docker tag "$previous" "aria-piano:rollback-$stamp"
PIANO_IMAGE="aria-piano:rollback-$stamp" docker compose --env-file .env.production \
  -f compose.yaml -f compose.restore.yaml up -d --no-build --pull never --wait piano
```

Kiểm tra lại health, đăng nhập, tệp gốc, đoạn A–B, lịch sử và mục tiêu. Đối chiếu phần phát sinh sau sao lưu trước khi mở lại lưu lượng. Lưu `PIANO_IMAGE`, `RESTORE_VOLUME` và `COMPOSE_FILE=compose.yaml:compose.restore.yaml` vào cấu hình triển khai Linux nếu giữ volume mới. Kiểm tra lại volume gắn tại /data sau mỗi lần chuyển.
