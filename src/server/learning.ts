import { asc, eq, and } from "drizzle-orm";
import type { Db } from "./database";
import { learningEvents } from "./schema";
import { course, versions } from "../lib/learn/course";
import type { Entry } from "../lib/learn/progress";
export function activeLessons() {
	return (
		versions[Number(process.env.COURSE_RELEASE) - 1] ??
		(process.env.APP_ENV === "production" ? versions[1] : course)
	);
}
export function records(db: Db, userId: string): Entry[] {
	return db
		.select({ payload: learningEvents.payload })
		.from(learningEvents)
		.where(eq(learningEvents.userId, userId))
		.orderBy(asc(learningEvents.createdAt), asc(learningEvents.id))
		.all()
		.map((row) => JSON.parse(row.payload));
}
export function append(db: Db, userId: string, event: Entry) {
	const payload = JSON.stringify(event);
	return db.transaction((tx) => {
		tx.insert(learningEvents)
			.values({
				userId,
				clientId: event.id,
				lesson: event.lesson,
				revision: event.version,
				createdAt: event.at,
				payload,
			})
			.onConflictDoNothing()
			.run();
		const saved = tx
			.select()
			.from(learningEvents)
			.where(
				and(
					eq(learningEvents.userId, userId),
					eq(learningEvents.clientId, event.id),
				),
			)
			.get();
		return saved?.payload === payload;
	});
}
