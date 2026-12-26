#!/bin/sh
# Chạy với image aria-piano:phase01 và dữ liệu dùng một lần.
set -eu
export BETTER_AUTH_URL=https://piano.example.test BETTER_AUTH_SECRET="$(openssl rand -hex 32)" GOOGLE_CLIENT_ID=mock-test GOOGLE_CLIENT_SECRET=mock-secret ALLOWED_EMAIL=piano@example.test
docker compose config -q
container=$(docker run -d -e BETTER_AUTH_SECRET -e BETTER_AUTH_URL -e GOOGLE_CLIENT_ID -e GOOGLE_CLIENT_SECRET -e ALLOWED_EMAIL -e APP_ENV=local -v /data aria-piano:phase01)
trap 'docker logs "$container" 2>&1|tail -15;docker rm -fv "$container" >/dev/null' EXIT
for round in 1 2; do
sleep 2
docker exec "$container" node --input-type=module -e '
import assert from "node:assert/strict"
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

for(const [path,code] of [["api/health",200],["setup",307],["login",200],["api/auth/sign-in/email",404],["api/auth/sign-up/email",404]]){
 const r=await fetch("http://127.0.0.1:3000/"+path,{redirect:"manual",method:path.includes("sign-")?"POST":"GET"})
 console.log(path,r.status)
 assert.equal(r.status,code)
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
