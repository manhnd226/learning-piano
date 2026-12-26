import { and, eq } from "drizzle-orm";
import type { Db } from "./database";
import { account, owner, user } from "./schema";

export function allowed(
	email: string,
	verified: boolean,
	expected = process.env.ALLOWED_EMAIL,
) {
	return Boolean(
		verified &&
			expected?.trim() &&
			email.toLowerCase() === expected.trim().toLowerCase(),
	);
}

export function isOwner(db: Db, userId: string, claim = false) {
	const identity = db
		.select({
			sub: account.accountId,
			email: user.email,
			verified: user.emailVerified,
		})
		.from(account)
		.innerJoin(user, eq(user.id, account.userId))
		.where(and(eq(account.userId, userId), eq(account.providerId, "google")))
		.get();
	if (!identity?.sub || !allowed(identity.email, identity.verified))
		return false;
	// A single fixed primary key arbitrates competing first sign-ins.
	if (claim)
		db.insert(owner)
			.values({ id: 1, userId, sub: identity.sub })
			.onConflictDoNothing()
			.run();
	const row = db.select().from(owner).where(eq(owner.id, 1)).get();
	return row?.userId === userId && row.sub === identity.sub;
}

export function localOwner(db: Db, id: string) {
	const row = db
		.select({ email: user.email })
		.from(user)
		.innerJoin(account, eq(account.userId, user.id))
		.where(and(eq(user.id, id), eq(account.providerId, "credential")))
		.get();
	return !!row && allowed(row.email, true);
}
