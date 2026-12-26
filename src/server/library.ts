import { randomUUID } from "node:crypto";
import { and, eq, desc, sql } from "drizzle-orm";
import { catalog as studies } from "../lib/library/catalog";
import { songs as tunes } from "../lib/library/songs";
import {
	seconds,
	type Card,
	type Piece,
	type Preview,
} from "../lib/library/model";
import type { Settings } from "../lib/practice/engine";
import type { Db } from "./database";
import {
	arrangements as songs,
	librarySettings as prefs,
	attempts,
} from "./schema";
import type { options } from "./import-music";
import type { z } from "zod";
// Study pieces stay first so the tutor keeps its default choice.
const catalog = [...studies, ...tunes];
export const isPersonal = (id: string) => !catalog.some((s) => s.id === id);
export function findPiece(
	db: Db,
	owner: string,
	id: string,
): Piece | undefined {
	const sample = catalog.find((s) => s.id === id);
	if (sample) return sample;
	const row = db
		.select({ payload: songs.payload })
		.from(songs)
		.where(and(eq(songs.owner, owner), eq(songs.id, id)))
		.get();
	return row && JSON.parse(row.payload);
}
export function duplicate(db: Db, owner: string, fingerprint: string) {
	return db
		.select({ id: songs.id })
		.from(songs)
		.where(and(eq(songs.owner, owner), eq(songs.fingerprint, fingerprint)))
		.get();
}
export function savePiece(
	db: Db,
	owner: string,
	preview: Preview,
	settings: z.infer<typeof options>,
	filename: string,
	original: Buffer,
) {
	const { title, format, music, warnings } = preview;
	const id = randomUUID();
	const piece: Piece = {
		id,
		title,
		format,
		music,
		warnings,
		author: "Tệp cá nhân",
		credit: filename,
		rights: "Quyền sử dụng do bạn xác nhận",
		evidence: "Bản gốc riêng tư · Bộ đọc 1",
		level: settings.level,
		style: settings.style,
		skill: settings.skill,
		version: 1,
	};
	return db
		.insert(songs)
		.values({
			owner,
			id,
			original,
			filename,
			parser: 1,
			fingerprint: preview.id,
			version: 1,
			createdAt: Date.now(),
			payload: JSON.stringify({
				...piece,
				duration: seconds(music),
				count: music.notes.length,
				bars: music.measures.length,
			}),
		})
		.onConflictDoNothing()
		.returning({ id: songs.id })
		.get();
}
export function preference(
	db: Db,
	owner: string,
	piece: string,
	change: { favorite: boolean } | { settings: string; updated: number },
) {
	db.insert(prefs)
		.values({ owner, piece, ...change })
		.onConflictDoUpdate({ target: [prefs.owner, prefs.piece], set: change })
		.run();
}
function card({ music, ...info }: Piece): Card {
	return {
		...info,
		duration: seconds(music),
		bars: music.measures.length,
		count: music.notes.length,
		favorite: false,
	};
}
export function library(db: Db, owner: string) {
	const items = catalog.map(card);
	for (const row of db
		.select({ payload: sql<string>`json_remove(${songs.payload},'$.music')` })
		.from(songs)
		.where(eq(songs.owner, owner))
		.orderBy(desc(songs.createdAt))
		.all()) {
		items.push({ ...JSON.parse(row.payload), favorite: false });
	}
	const byId = new Map(items.map((item) => [item.id, item]));
	for (const p of db.select().from(prefs).where(eq(prefs.owner, owner)).all()) {
		const item = byId.get(p.piece);
		if (!item) continue;
		item.favorite = p.favorite;
		if (p.settings && p.updated) {
			item.resume = JSON.parse(p.settings);
			item.latest = p.updated;
		}
	}
	for (const row of db
		.select({ payload: attempts.payload, at: attempts.createdAt })
		.from(attempts)
		.where(eq(attempts.userId, owner))
		.orderBy(desc(attempts.createdAt))
		.all()) {
		const a = JSON.parse(row.payload) as {
			arrangement: string;
			settings: Settings;
			version: number;
		};
		const item = byId.get(a.arrangement);
		if (item && item.version === a.version && row.at > (item.latest ?? 0)) {
			item.latest = row.at;
			item.resume = a.settings;
		}
	}
	return items;
}
export function lastPiece(db: Db, owner: string) {
	const latest = db
		.select()
		.from(prefs)
		.where(and(eq(prefs.owner, owner), sql`${prefs.updated} is not null`))
		.orderBy(desc(prefs.updated))
		.get();
	const attempt = db
		.select()
		.from(attempts)
		.where(eq(attempts.userId, owner))
		.orderBy(desc(attempts.createdAt))
		.get();
	const a = attempt && JSON.parse(attempt.payload);
	const usePrefs =
		latest?.updated && latest.updated > (attempt?.createdAt ?? 0);
	const id = usePrefs ? latest.piece : a?.arrangement;
	const piece = id && findPiece(db, owner, id);
	if (!piece) return null;
	const s: Settings = usePrefs
		? JSON.parse(latest.settings ?? "null")
		: a.settings;
	return { id: piece.id, title: piece.title, a: s.a, b: s.b };
}
