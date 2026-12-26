import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export function openDatabase(
	path = process.env.DATABASE_PATH || "./data/aria.db",
) {
	mkdirSync(dirname(path), { recursive: true });
	const sqlite = new Database(path);
	sqlite.pragma("foreign_keys = ON");
	sqlite.pragma("journal_mode = WAL");
	const db = drizzle(sqlite, { schema });
	migrate(db, { migrationsFolder: "drizzle" });
	return db;
}
export type Db = ReturnType<typeof openDatabase>;
let instance: Db | undefined;
export function database() {
	instance ??= openDatabase();
	return instance;
}
