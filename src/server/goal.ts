import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "./database";
import { musicGoal } from "./schema";
import { findPiece } from "./library";
import { activeLessons } from "./learning";
const schema = z.strictObject({
	piece: z.string(),
	lesson: z.string(),
	a: z.int().positive(),
	b: z.int().positive(),
});
export function getGoal(db: Db, userId: string) {
	const row = db
		.select()
		.from(musicGoal)
		.where(eq(musicGoal.userId, userId))
		.get();
	if (!row) return null;
	const piece = findPiece(db, userId, row.piece);
	if (
		!piece ||
		piece.version !== row.version ||
		!activeLessons().some((l) => l.id === row.lesson)
	)
		return null;
	return {
		piece: piece.id,
		title: piece.title,
		lesson: row.lesson,
		a: row.a,
		b: row.b,
	};
}
export function setGoal(db: Db, userId: string, raw: unknown) {
	if (raw === null) {
		db.delete(musicGoal).where(eq(musicGoal.userId, userId)).run();
		return true;
	}
	const parsed = schema.safeParse(raw);
	if (!parsed.success) return false;
	const { a, b, lesson, piece } = parsed.data;
	const song = findPiece(db, userId, piece);
	if (
		!song ||
		a > b ||
		b > song.music.measures.length ||
		!activeLessons().some((l) => l.id === lesson) ||
		!song.music.notes.some((t) => t.bar >= a && t.bar <= b)
	)
		return false;
	const data = { ...parsed.data, version: song.version };
	db.insert(musicGoal)
		.values({ userId, ...data })
		.onConflictDoUpdate({ target: musicGoal.userId, set: data })
		.run();
	return true;
}
