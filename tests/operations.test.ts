import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { openDatabase } from "../src/server/database";
import { checkConfig, checkStorage } from "../src/server/readiness";

test("production needs Google, HTTPS, a valid course and persistent storage", () => {
	const env = {
		...process.env,
		GOOGLE_CLIENT_ID: "fake",
		GOOGLE_CLIENT_SECRET: "fake",
		BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
		ALLOWED_EMAIL: "test@example.test",
		DATABASE_PATH: "/data/aria.db",
		BETTER_AUTH_URL: "https://example.test",
		LOCAL_PASSWORD: "",
		COURSE_RELEASE: "9",
	};
	checkConfig(env);
	checkConfig({ ...env, ALLOWED_EMAIL: "a@example.test, b@example.test" });
	for (const bad of [
		{ GOOGLE_CLIENT_SECRET: "" },
		{ BETTER_AUTH_URL: "http://example.test" },
		{ ALLOWED_EMAIL: "" },
		{ ALLOWED_EMAIL: "a@example.test,wrong" },
		{ LOCAL_PASSWORD: "test" },
		{ COURSE_RELEASE: "10" },
		{ DATABASE_PATH: "/tmp/test.db" },
	])
		assert.throws(() => checkConfig({ ...env, ...bad }));
});
test("migrate a restored pre-repertoire snapshot and reject wrong keys, tampering and overwrite", (t) => {
	const root = mkdtempSync(join(tmpdir(), "piano-ops-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const old = join(root, "old.db"),
		next = join(root, "next.db"),
		archive = join(root, "archive"),
		key = join(root, "backup.key");
	const migrationsFolder = join(root, "drizzle");
	cpSync("drizzle", migrationsFolder, { recursive: true });
	const journal = join(migrationsFolder, "meta/_journal.json");
	const parsed = JSON.parse(readFileSync(journal, "utf8"));
	parsed.entries = parsed.entries.slice(0, 5);
	writeFileSync(journal, JSON.stringify(parsed));
	const db = new Database(old);
	try {
		db.pragma("journal_mode = WAL");
		migrate(drizzle(db), { migrationsFolder });
		db.prepare("INSERT INTO user (id,name,email) VALUES (?,?,?)").run(
			"1",
			"fixture",
			"test@example.test",
		);
		db.prepare(
			"INSERT INTO daily_plans (user_id,day,payload) VALUES (?,?,?)",
		).run("1", "123", "{}");
		const run = (mode: string, path: string) =>
			execFileSync(process.execPath, ["scripts/recovery.mts", mode, archive], {
				env: { ...process.env, DATABASE_PATH: path, BACKUP_KEY_FILE: key },
				stdio: "pipe",
			});
		const secret = randomBytes(32).toString("hex");
		writeFileSync(key, secret);
		run("backup", old);
		assert.throws(() => run("backup", old));
		writeFileSync(key, randomBytes(32).toString("hex"));
		assert.throws(() => run("restore", next));
		assert.ok(!existsSync(next));
		writeFileSync(key, secret);
		run("restore", next);
		assert.throws(() => run("restore", next));
		const restored = openDatabase(next);
		try {
			checkStorage(restored);
			assert.deepEqual(
				restored.$client.prepare("select day from daily_plans").get(),
				{ day: "123" },
			);
		} finally {
			restored.$client.close();
		}
		assert.throws(() => db.prepare("select * from music_goal"));
		const file = join(archive, "snapshot.aria");
		const data = readFileSync(file);
		data[15] ^= 1;
		writeFileSync(file, data);
		assert.throws(() => run("restore", join(root, "corrupt.db")));
		assert.ok(!existsSync(join(root, "corrupt.db")));
	} finally {
		db.close();
	}
});
