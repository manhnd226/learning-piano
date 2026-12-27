#!/bin/sh
# Gọi qua Makefile. Các bước và giới hạn: docs/van-hanh.md.
set -eu
cd "$(dirname "$0")/.."
env_file=.env.production
releases=.deploy/releases.tsv
resume="" probe="" trial=""

say() { printf '\n==> %s\n' "$*"; }
die() { printf 'Lỗi: %s\n' "$*" >&2; exit 1; }
dc() { docker compose --env-file "$env_file" "$@"; }

get_env() { sed -n "s/^$1=//p" "$env_file" | tail -n 1 | sed "s/^[\"']//;s/[\"']\$//"; }
# Ghi tệp tạm rồi đổi tên để không làm hỏng cấu hình khi bị ngắt.
set_env() {
	(umask 077 && { grep -v "^$1=" "$env_file" || true; printf '%s=%s\n' "$1" "$2"; } > "$env_file.tmp")
	mv "$env_file.tmp" "$env_file"
}

cleanup() {
	code=$?
	trap - EXIT
	[ -z "$probe" ] || docker rm -f "$probe" >/dev/null 2>&1 || true
	[ -z "$trial" ] || docker volume rm "$trial" >/dev/null 2>&1 ||
		echo "Chưa xóa được volume thử $trial. Volume chứa dữ liệu riêng, hãy tự dọn." >&2
	if [ -n "$resume" ]; then
		echo "Mở lại container cũ." >&2
		docker start "$resume" >/dev/null || echo "Không mở lại được. Chạy: docker start $resume" >&2
	fi
	exit "$code"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

check_config() {
	command -v docker >/dev/null || die "chưa cài Docker"
	[ -f "$env_file" ] || die "thiếu $env_file. Sao chép từ .env.production.example rồi đặt quyền 600"
	[ -z "$(find "$env_file" -perm -004)" ] || die "$env_file đang cho mọi người đọc. Chạy: chmod 600 $env_file"
	dc config -q
}

check_release() {
	changes=$(git status --porcelain)
	[ -z "$changes" ] || die "còn thay đổi chưa commit, image sẽ không khớp mã commit:
$changes"
	docker network inspect npm_network >/dev/null 2>&1 || die "chưa có mạng npm_network"
}

# Image của container có thể đã bị xóa khi build lại cùng tag. Chỉ nhận bản thay thế cùng commit.
find_rebuilt() {
	label='{{index .Config.Labels "org.opencontainers.image.revision"}}'
	tag=$(docker inspect --format '{{.Config.Image}}' "$cid")
	revision=$(docker inspect --format "$label" "$cid")
	[ -n "$revision" ] && [ "$revision" != dev ] &&
		[ "$(docker image inspect --format "$label" "$tag" 2>/dev/null)" = "$revision" ] ||
		die "image đang chạy không còn trên máy. Build lại commit ${revision:-cũ} với tag $tag rồi thử lại"
	current=$(docker image inspect --format '{{.Id}}' "$tag")
	echo "Image gốc của container đã bị xóa. Dùng bản build lại cùng commit: $tag" >&2
}

# Đặt cid, current (image đang dùng) và volume của bản hiện có. Rỗng nếu cài mới.
load_current() {
	cid=$(dc ps -aq piano) current="" volume=""
	expected=$(dc config | awk '/^volumes:/{v=1;next} /^[^ ]/{v=0} v&&/^  piano-data:/{p=1;next} v&&/^  [^ ]/{p=0} v&&p&&$1=="name:"{print $2}' | tr -d "\"'")
	[ -n "$expected" ] || die "không đọc được tên volume từ Compose"
	if [ -n "$cid" ]; then
		current=$(docker inspect --format '{{.Image}}' "$cid")
		docker image inspect "$current" >/dev/null 2>&1 || find_rebuilt
		volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$cid")
		[ "$volume" = "$expected" ] ||
			die "container dùng volume $volume nhưng cấu hình trỏ tới $expected. Kiểm tra RESTORE_VOLUME và COMPOSE_FILE"
	elif docker volume inspect "$expected" >/dev/null 2>&1; then
		volume=$expected
	fi
}

running() { [ -n "$cid" ] && [ "$(docker inspect --format '{{.State.Running}}' "$cid")" = true ]; }

# Thử quyền trước khi dừng ứng dụng.
load_backup() {
	BACKUP_DIR=${BACKUP_DIR:-$(get_env BACKUP_DIR)}
	BACKUP_KEY_FILE=${BACKUP_KEY_FILE:-$(get_env BACKUP_KEY_FILE)}
	export BACKUP_DIR BACKUP_KEY_FILE
	case "$BACKUP_DIR" in /*) ;; *) die "đặt BACKUP_DIR là đường dẫn tuyệt đối trong $env_file" ;; esac
	case "$BACKUP_KEY_FILE" in /*) ;; *) die "đặt BACKUP_KEY_FILE là đường dẫn tuyệt đối trong $env_file" ;; esac
	[ -d "$BACKUP_DIR" ] || die "không thấy thư mục $BACKUP_DIR"
	[ -f "$BACKUP_KEY_FILE" ] || die "không thấy khóa $BACKUP_KEY_FILE"
	[ -z "${1:-}" ] || docker run --rm --network none --cap-drop ALL \
		--mount "type=bind,src=$BACKUP_KEY_FILE,dst=/run/backup.key,readonly" -v "$BACKUP_DIR:/archives" \
		"$1" sh -c 'test -r /run/backup.key && test -w /archives' ||
		die "UID 1000 cần đọc được khóa và ghi được thư mục sao lưu"
}

stop_app() {
	if running; then resume=$cid; dc stop piano; fi
}

preflight() {
	check_config
	check_release
	load_current
	if [ -n "$volume" ]; then load_backup "$current"; fi
	echo "Cấu hình sẵn sàng. Commit $(git rev-parse --short HEAD), volume ${volume:-mới}."
}

build() {
	PIANO_REVISION=$(git rev-parse HEAD)
	PIANO_IMAGE=aria-piano:git-$PIANO_REVISION
	export PIANO_REVISION PIANO_IMAGE
	if docker image inspect "$PIANO_IMAGE" >/dev/null 2>&1; then
		label=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$PIANO_IMAGE")
		[ "$label" = "$PIANO_REVISION" ] || die "tag $PIANO_IMAGE đã dùng cho bản khác"
		say "Dùng lại $PIANO_IMAGE"
	else
		say "Build $PIANO_IMAGE"
		dc build piano
	fi
	image=$(docker image inspect --format '{{.Id}}' "$PIANO_IMAGE")
}

smoke() {
	say "Smoke với dữ liệu tạm"
	sh scripts/docker-smoke.sh "$image"
}

wait_health() {
	n=0
	until docker exec "$1" node -e 'fetch("http://127.0.0.1:3000/api/health").then(r=>process.exit(r.ok?0:1),()=>process.exit(1))' 2>/dev/null; do
		n=$((n + 1))
		[ "$n" -lt 60 ] || return 1
		sleep 1
	done
}

count_rows='import {DatabaseSync} from "node:sqlite";const db=new DatabaseSync("/data/aria.db",{readOnly:true});const has=db.prepare("select 1 from sqlite_schema where type=? and name=?");console.log(["user","learning_events","arrangements","attempts"].map(t=>t+"="+(has.get("table",t)?db.prepare("select count(*) as n from "+t).get().n:0)).join(" "))'

try_migration() {
	say "Thử bản mới trên bản sao dữ liệu"
	trial=$(docker volume create)
	sh scripts/docker-recovery.sh restore "$image" "$trial" "$stamp"
	before=$(docker run --rm --network none -v "$trial:/data" "$image" node --input-type=module -e "$count_rows")
	probe=$(docker run -d --network none -v "$trial:/data" -e APP_ENV=production \
		-e BETTER_AUTH_URL=https://piano.example.test -e BETTER_AUTH_SECRET="$(openssl rand -hex 32)" \
		-e GOOGLE_CLIENT_ID=test -e GOOGLE_CLIENT_SECRET=test -e ALLOWED_EMAIL=test@example.test "$image")
	wait_health "$probe" || { docker logs --tail 30 "$probe" >&2; die "bản mới không chạy được trên bản sao dữ liệu"; }
	after=$(docker exec "$probe" node --input-type=module -e "$count_rows")
	[ "$before" = "$after" ] || die "số bản ghi thay đổi sau migration: $before -> $after"
	echo "Số bản ghi khớp: $after"
	docker rm -f "$probe" >/dev/null
	probe=""
	docker volume rm "$trial" >/dev/null
	trial=""
}

start_app() {
	say "Khởi chạy $PIANO_IMAGE"
	# Từ đây DB có thể đã đổi schema, không tự mở lại container cũ.
	resume=""
	dc up -d --no-build --pull never --wait --wait-timeout 120 piano || {
		dc logs --tail 30 piano >&2
		die "bản mới chưa khỏe. Xem make logs. Nếu cần quay lui: make rollback STAMP=${stamp:-...}"
	}
	dc ps
}

public_health() {
	url=$(get_env BETTER_AUTH_URL)/api/health
	curl -fsS --max-time 10 "$url" && echo " $url"
}

deploy() {
	preflight
	build
	stamp=""
	if [ "$current" != "$image" ]; then
		smoke
		if [ -n "$volume" ]; then
			load_backup "$image"
			stamp=$(date -u +%Y%m%dT%H%M%SZ)
			say "Sao lưu $volume thành $stamp"
			stop_app
			sh scripts/docker-recovery.sh backup "$image" "$volume" "$stamp"
			try_migration
			if [ -n "$current" ]; then
				mkdir -p .deploy
				printf '%s\t%s\t%s\t%s\n' "$stamp" "$current" "$volume" "$PIANO_IMAGE" >> "$releases"
			fi
		fi
	fi
	[ "$(docker image inspect --format '{{.Id}}' "$PIANO_IMAGE")" = "$image" ] || die "tag $PIANO_IMAGE đã bị đổi"
	set_env PIANO_IMAGE "$PIANO_IMAGE"
	set_env PIANO_REVISION "$PIANO_REVISION"
	start_app
	public_health || echo "Chưa gọi được tên miền. Kiểm tra DNS, chứng chỉ và Nginx Proxy Manager." >&2
	say "Đã chuyển sang $PIANO_IMAGE"
	[ -z "$stamp" ] || echo "Chép bản sao $BACKUP_DIR/$stamp sang nơi lưu độc lập."
}

backup() {
	check_config
	load_current
	[ -n "$volume" ] || die "chưa có dữ liệu để sao lưu"
	tool=${current:-$(get_env PIANO_IMAGE)}
	[ -n "$tool" ] || die "không biết image để chạy sao lưu"
	load_backup "$tool"
	stamp=$(date -u +%Y%m%dT%H%M%SZ)
	stop_app
	sh scripts/docker-recovery.sh backup "$tool" "$volume" "$stamp"
	echo "Đã tạo $BACKUP_DIR/$stamp"
	# cleanup mở lại container nếu trước đó đang chạy.
}

rollback() {
	stamp=$1
	[ -n "$stamp" ] || die "thiếu STAMP. Chạy make releases để xem danh sách"
	check_config
	load_current
	[ -n "$cid" ] || die "không thấy container hiện tại"
	previous=$([ ! -f "$releases" ] || awk -F '\t' -v s="$stamp" '$1==s{print $2}' "$releases")
	[ -n "$previous" ] || die "không có lần nâng cấp $stamp trong $releases"
	docker image inspect "$previous" >/dev/null 2>&1 || die "image cũ $previous không còn trên máy"
	load_backup "$current"
	# Thư mục sao lưu thuộc UID 1000, tài khoản triển khai có thể không đọc được bên trong.
	docker run --rm --network none --cap-drop ALL -v "$BACKUP_DIR:/archives:ro" "$current" \
		test -r "/archives/$stamp/manifest.json" || die "không thấy bản sao $BACKUP_DIR/$stamp"
	echo "Dữ liệu sẽ trở về thời điểm $stamp. Phần học sau đó không còn trong ứng dụng, nhưng volume $volume được giữ lại."
	printf 'Gõ lại STAMP để tiếp tục: '
	read -r answer || answer=""
	[ "$answer" = "$stamp" ] || die "đã hủy"

	stop_app
	latest=before-rollback-$(date -u +%Y%m%dT%H%M%SZ)
	sh scripts/docker-recovery.sh backup "$current" "$volume" "$latest" ||
		echo "Không sao lưu được dữ liệu mới nhất. Dữ liệu vẫn nằm trong volume $volume." >&2
	RESTORE_VOLUME=$(docker volume create)
	trial=$RESTORE_VOLUME
	sh scripts/docker-recovery.sh restore "$current" "$RESTORE_VOLUME" "$stamp"
	PIANO_IMAGE=aria-piano:rollback-$stamp
	docker tag "$previous" "$PIANO_IMAGE"
	PIANO_REVISION=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$previous")
	COMPOSE_FILE=$(get_env COMPOSE_FILE)
	COMPOSE_FILE=${COMPOSE_FILE:-compose.yaml}
	case ":$COMPOSE_FILE:" in *:compose.restore.yaml:*) ;; *) COMPOSE_FILE=$COMPOSE_FILE:compose.restore.yaml ;; esac
	export RESTORE_VOLUME PIANO_IMAGE PIANO_REVISION COMPOSE_FILE
	trial=""
	for name in RESTORE_VOLUME PIANO_IMAGE PIANO_REVISION COMPOSE_FILE; do
		eval "set_env $name \"\$$name\""
	done
	start_app
	say "Đã quay lui. Volume trước đó: $volume"
}

case "${1:-}" in
preflight) preflight ;;
build) check_config; check_release; build; smoke ;;
deploy) deploy ;;
backup) backup ;;
rollback) rollback "${2:-}" ;;
releases) if [ -f "$releases" ]; then printf 'STAMP\tIMAGE TRƯỚC\tVOLUME\tIMAGE MỚI\n'; cat "$releases"; else echo "Chưa có lần nâng cấp nào."; fi ;;
status) check_config; dc ps -a; dc images ;;
logs) check_config; dc logs --tail 100 -f piano ;;
health) check_config; public_health ;;
*) die "deploy.sh preflight|build|deploy|backup|rollback|releases|status|logs|health" ;;
esac
