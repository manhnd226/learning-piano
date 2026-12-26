import { createHash } from "node:crypto";
import type { Db } from "./database";
import { attempts } from "./schema";
import type { Attempt } from "../lib/practice/attempt";
import { and, eq } from "drizzle-orm";
// Opaque partition for offline attempts. Authorization always uses the session.
export const scope = (id: string) =>
	createHash("sha256").update(`aria/practice/${id}`).digest("hex");

export function storeAttempt(db: Db, userId: string, data: Attempt) {
	const payload = JSON.stringify(data);
	const { clientId } = data;
	const saved = db.transaction((tx) => {
		tx.insert(attempts)
			.values({ userId, clientId, payload, createdAt: Date.now() })
			.onConflictDoNothing()
			.run();
		return tx
			.select()
			.from(attempts)
			.where(and(eq(attempts.userId, userId), eq(attempts.clientId, clientId)))
			.get();
	});
	return saved?.payload === payload;
}
