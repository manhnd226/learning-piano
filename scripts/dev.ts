import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

if (!existsSync(".env.local")) {
	const password = randomBytes(15).toString("base64url");
	writeFileSync(
		".env.local",
		[
			"APP_ENV=local",
			"BETTER_AUTH_URL=http://localhost:3100",
			`BETTER_AUTH_SECRET=${randomBytes(36).toString("base64url")}`,
			"ALLOWED_EMAIL=piano@localhost.test",
			`LOCAL_PASSWORD=${password}`,
			"DATABASE_PATH=./data/local.db",
			"",
		].join("\n"),
		{ flag: "wx", mode: 0o600 },
	);
	console.log(
		"Đã tạo .env.local. Xem ALLOWED_EMAIL và LOCAL_PASSWORD trong tệp này để đăng nhập.",
	);
}
process.loadEnvFile(".env.local");
if (
	["local", "test"].includes(process.env.APP_ENV ?? "") &&
	process.env.LOCAL_PASSWORD &&
	!existsSync(process.env.DATABASE_PATH || "./data/aria.db")
) {
	const seed = spawnSync(
		process.execPath,
		["--import", "tsx", "scripts/seed.ts"],
		{ stdio: "inherit" },
	);
	if (seed.status !== 0) process.exit(1);
}
