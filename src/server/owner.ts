import { and, eq } from "drizzle-orm";
import type { Db } from "./database";
import { account, owner, user } from "./schema";

/** ALLOWED_EMAIL holds one address or several, separated by commas. */
export function allowedEmails(list = process.env.ALLOWED_EMAIL ?? "") {
	return [
		...new Set(
			list
				.split(/[,;\s]+/)
				.map((email) => email.toLowerCase())
				.filter(Boolean),
		),
	];
}

export function allowed(
	email: string,
	verified: boolean,
	expected = process.env.ALLOWED_EMAIL,
) {
	return verified && allowedEmails(expected).includes(email.toLowerCase());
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
	// Unique user and sub columns arbitrate competing first sign-ins.
	if (claim)
		db.insert(owner)
			.values({ userId, sub: identity.sub })
			.onConflictDoNothing()
			.run();
	const row = db.select().from(owner).where(eq(owner.userId, userId)).get();
	return row?.sub === identity.sub;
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
