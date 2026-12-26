#!/bin/sh
# Chỉ dùng dữ liệu tạm, không nối mạng bên ngoài.
set -eu
export BETTER_AUTH_URL=https://piano.example.test BETTER_AUTH_SECRET="$(openssl rand -hex 32)" GOOGLE_CLIENT_ID=mock-test GOOGLE_CLIENT_SECRET=mock-secret ALLOWED_EMAIL=piano@example.test
image=${1:-aria-piano:phase08-test}
docker compose config -q
RESTORE_VOLUME=test-only docker compose -f compose.yaml -f compose.restore.yaml config -q
# Cấu hình production thiếu phải thoát trước khi phục vụ.
code=0
docker run --rm --network none -v /data -e APP_ENV=production "$image" >/dev/null 2>&1 || code=$?
test "$code" -eq 1
docker image inspect --format '{{.Id}} {{.Config.User}}' "$image"
container=$(docker run -d -e BETTER_AUTH_SECRET -e BETTER_AUTH_URL -e GOOGLE_CLIENT_ID -e GOOGLE_CLIENT_SECRET -e ALLOWED_EMAIL -e APP_ENV=production --network none --cap-drop ALL --security-opt no-new-privileges -v /data "$image")
trap 'docker rm -fv "$container" >/dev/null' EXIT
for round in 1 2; do
n=0
until docker exec "$container" node -e 'fetch("http://127.0.0.1:3000/api/health").then(r=>process.exit(r.ok?0:1))' 2>/dev/null; do
 n=$((n+1))
 if [ "$n" -ge 20 ];then echo "Healthcheck thất bại"; exit 1;fi
 sleep 1
done
docker exec "$container" node --input-type=module -e '
import assert from "node:assert/strict"
assert.notEqual(process.getuid(),0)
const base=process.env.BETTER_AUTH_URL
const start=await fetch("http://127.0.0.1:3000/api/auth/sign-in/social",{
 method:"POST",redirect:"manual",headers:{"Content-Type":"application/json",Origin:base},
 body:JSON.stringify({provider:"google",callbackURL:"/setup",disableRedirect:true})
})
assert.equal(start.status,200)
const consent=new URL((await start.json()).url)
assert.equal(consent.hostname,"accounts.google.com")
assert.equal(consent.searchParams.get("redirect_uri"),base+"/api/auth/callback/google")
console.log("Google OAuth redirect OK")

for(const [path,code] of [["api/health",200],["setup",307],["learn/113",307],["library",307],["api/tutor/plan",401],["api/learning",401],["login",200],["api/auth/sign-in/email",404],["api/auth/sign-up/email",404]]){
 const r=await fetch("http://127.0.0.1:3000/"+path,{redirect:"manual",method:path.includes("sign-")?"POST":"GET"})
 console.log(path,r.status)
 assert.equal(r.status,code)
 if(path==="api/health")assert.deepEqual(await r.json(),{ok:true})
 if(path==="login"){const html=await r.text();assert(html.includes("Đăng nhập bằng Google"));assert(!html.includes("type=\"password\""))}
}
'
if [ "$round" = 1 ];then
docker exec "$container" node --input-type=module -e 'import {DatabaseSync} from "node:sqlite";const d=new DatabaseSync("/data/aria.db");d.prepare("insert into user (id,name,email,email_verified) values (?,?,?,1)").run("test","test","test@example.test")'
docker restart "$container" >/dev/null
else
docker exec "$container" node --input-type=module -e 'import {DatabaseSync} from "node:sqlite";const d=new DatabaseSync("/data/aria.db");if(d.prepare("select count(*) as n from user").get().n!==1)process.exit(1);console.log("persistent user OK")'
fi
done
source_volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}' "$container")
docker stop "$container" >/dev/null
work=$(mktemp -d)
target=$(docker volume create)
cleanup() {
 docker rm -fv "$container" >/dev/null
 docker volume rm "$target" >/dev/null
 docker run --rm --network none -u 0 -v "$work:/work" "$image" chown -R "$(id -u):$(id -g)" /work
 rm -rf "$work"
}
trap cleanup EXIT
export BACKUP_DIR="$work/archive" BACKUP_KEY_FILE="$work/recovery.key"
mkdir "$BACKUP_DIR"
openssl rand -hex 32 > "$BACKUP_KEY_FILE"
# Chỉ thay quyền trên thư mục thử tạm.
docker run --rm --network none -u 0 -v "$work:/work" "$image" sh -c 'chown 1000:1000 /work/archive /work/recovery.key && chmod 600 /work/recovery.key'
sh scripts/docker-recovery.sh backup "$image" "$source_volume" test
sh scripts/docker-recovery.sh restore "$image" "$target" test
docker run --rm --network none -v "$target:/data" "$image" node --input-type=module -e 'import {DatabaseSync} from "node:sqlite";const db=new DatabaseSync("/data/aria.db");if(db.prepare("SELECT id FROM user").get().id!=="test")process.exit(1); console.log("Restored volume OK")'
