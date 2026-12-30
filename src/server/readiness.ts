import { statfsSync } from "node:fs";
import { dirname } from "node:path";
import type { Db } from "./database";
import { allowedEmails } from "./owner";

export function checkConfig(env: NodeJS.ProcessEnv) {
	const emails = allowedEmails(env.ALLOWED_EMAIL);
	const url = new URL(env.BETTER_AUTH_URL ?? "");
	if (
		url.protocol !== "https:" ||
		url.origin !== env.BETTER_AUTH_URL ||
		!env.GOOGLE_CLIENT_ID?.trim() ||
		!env.GOOGLE_CLIENT_SECRET?.trim() ||
		!emails.length ||
		!emails.every((email) => /^[^@]+@[^@]+\.[^@]+$/.test(email)) ||
		(env.BETTER_AUTH_SECRET?.trim().length ?? 0) < 32 ||
		env.LOCAL_PASSWORD ||
		env.DATABASE_PATH !== "/data/aria.db" ||
		!/^[1-8]$/.test(env.COURSE_RELEASE ?? "2")
	)
		throw Error("Cấu hình production không hợp lệ");
}
export function checkSpace(path: string) {
	const { bavail, bsize } = statfsSync(dirname(path));
	if (bavail * bsize < 64 * 1024 * 1024)
		throw Error("Cần ít nhất 64 MiB trống trên volume dữ liệu");
}
export function checkStorage(db: Db) {
	const sqlite = db.$client;
	if (sqlite.name !== ":memory:") checkSpace(sqlite.name);
	sqlite.prepare("select id from owner_profile limit 1").get();
	sqlite.prepare("select user_id from music_goal limit 1").get();
}
