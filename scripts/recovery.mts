import { DatabaseSync, backup } from "node:sqlite";
import {
	createCipheriv,
	createDecipheriv,
	createHash,
	randomBytes,
} from "node:crypto";
import {
	createReadStream,
	createWriteStream,
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import assert from "node:assert/strict";

function inspect(file: string) {
	const db = new DatabaseSync(file, { readOnly: true });
	try {
		assert.deepEqual(
			db
				.prepare("PRAGMA integrity_check")
				.all()
				.map((r) => r.integrity_check),
			["ok"],
		);
		assert.equal(db.prepare("PRAGMA foreign_key_check").get(), undefined);
		const tables = db
			.prepare(
				"SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
			)
			.all();
		const counts = Object.fromEntries(
			tables.map(({ name }) => {
				if (typeof name !== "string" || !/^\w+$/.test(name)) throw Error();
				return [
					name,
					db.prepare(`SELECT count(*) AS n FROM "${name}"`).get()?.n,
				];
			}),
		);
		const migration = db
			.prepare(
				"SELECT hash,created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1",
			)
			.get();
		if (!migration || counts.user === undefined) throw Error();
		return { counts, migration: { ...migration } };
	} finally {
		db.close();
	}
}
async function checksum(file: string) {
	const hash = createHash("sha256");
	for await (const block of createReadStream(file)) hash.update(block);
	return hash.digest("hex");
}
async function main() {
	process.umask(0o077);
	const [mode, folder] = process.argv.slice(2);
	const path = process.env.DATABASE_PATH;
	if (
		!path ||
		!folder ||
		!["backup", "restore"].includes(mode) ||
		!process.env.BACKUP_KEY_FILE
	)
		throw Error();
	const key = readFileSync(process.env.BACKUP_KEY_FILE, "utf8").trim();
	if (!/^[0-9a-f]{64}$/i.test(key)) throw Error();
	const secret = Buffer.from(key, "hex");
	const db = resolve(path);
	const archive = join(folder, "snapshot.aria");
	const meta = join(folder, "manifest.json");
	const start = performance.now();
	if (
		mode === "restore" &&
		["", "-wal", "-shm", "-journal"].some((ext) => existsSync(db + ext))
	)
		throw Error();
	const work = mkdtempSync(join(dirname(db), ".recovery-"));
	const snapshot = join(work, "snapshot.db");
	try {
		if (mode === "backup") {
			const source = new DatabaseSync(db, { readOnly: true });
			try {
				await backup(source, snapshot);
			} finally {
				source.close();
			}
			const iv = randomBytes(12);
			const manifest = JSON.stringify(
				{
					version: 1,
					created: new Date().toISOString(),
					revision: process.env.PIANO_REVISION ?? "dev",
					iv: iv.toString("hex"),
					sha256: await checksum(snapshot),
					...inspect(snapshot),
				},
				null,
				2,
			);
			const cipher = createCipheriv("aes-256-gcm", secret, iv);
			cipher.setAAD(Buffer.from(manifest));
			mkdirSync(folder, { mode: 0o700 });
			try {
				await pipeline(
					createReadStream(snapshot),
					cipher,
					createWriteStream(archive, { flags: "wx", flush: true }),
				);
				writeFileSync(join(folder, "tag"), cipher.getAuthTag(), {
					flag: "wx",
					flush: true,
				});
				writeFileSync(meta, manifest, { flag: "wx", flush: true });
			} catch (e) {
				rmSync(folder, { recursive: true, force: true });
				throw e;
			}
		} else {
			const raw = readFileSync(meta);
			const info = JSON.parse(raw.toString());
			if (info.version !== 1 || !/^([a-f0-9]{24})$/.test(info.iv))
				throw Error();
			const decipher = createDecipheriv(
				"aes-256-gcm",
				secret,
				Buffer.from(info.iv, "hex"),
				{ authTagLength: 16 },
			);
			decipher.setAAD(raw);
			decipher.setAuthTag(readFileSync(join(folder, "tag")));
			await pipeline(
				createReadStream(archive),
				decipher,
				createWriteStream(snapshot, { flags: "wx", flush: true }),
			);
			assert.equal(await checksum(snapshot), info.sha256);
			assert.deepEqual(inspect(snapshot), {
				counts: info.counts,
				migration: info.migration,
			});
			// Publish only a verified file, atomically and without replacing an existing DB.
			linkSync(snapshot, db);
		}
		console.log(`${mode} OK · ${Math.round(performance.now() - start)} ms`);
	} finally {
		rmSync(work, { recursive: true, force: true });
	}
}
main().catch(() => {
	console.error(
		"Thao tác thất bại. Kiểm tra DATABASE_PATH, BACKUP_KEY_FILE, dung lượng, tính toàn vẹn và đích chưa tồn tại.",
	);
	process.exitCode = 1;
});
