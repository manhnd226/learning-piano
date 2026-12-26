#!/bin/sh
# Chạy một lần khi ứng dụng đã dừng. Không tạo nhầm volume khi gõ sai tên.
set -eu
[ "$#" -eq 4 ] || { echo "docker-recovery.sh backup|restore IMAGE VOLUME NAME" >&2; exit 2; }
mode=$1 image=$2 volume=$3 name=$4
case "$name" in ""|.*|*[!a-zA-Z0-9._-]*) exit 2;; esac
case "$mode" in backup) access=rw;; restore) access=ro;; *) exit 2;; esac
: "${BACKUP_DIR:?}" "${BACKUP_KEY_FILE:?}"
test -d "$BACKUP_DIR" && test -f "$BACKUP_KEY_FILE" || exit 2
docker volume inspect "$volume" >/dev/null
if [ -n "$(docker ps -q --filter "volume=$volume")" ]; then
 echo "Cần dừng container đang dùng volume này trước." >&2
 exit 1
fi
docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges \
 --mount "type=volume,src=$volume,dst=/data" \
 --mount "type=bind,src=$BACKUP_KEY_FILE,dst=/run/backup.key,readonly" \
 -v "$BACKUP_DIR:/archives:$access" -e BACKUP_KEY_FILE=/run/backup.key \
 "$image" node scripts/recovery.mts "$mode" "/archives/$name"
