import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { headers } from "next/headers";
import { database } from "./database";
import { allowed, allowedEmails, isOwner, localOwner } from "./owner";
import * as schema from "./schema";

import { googleEnabled, localMode } from "./mode";
export function configured() {
	const env = process.env;
	return Boolean(
		allowedEmails().length &&
			env.BETTER_AUTH_URL &&
			(googleEnabled() || localMode()) &&
			(env.BETTER_AUTH_SECRET?.length ?? 0) >= 32,
	);
}
function createAuth() {
	const db = database();
	return betterAuth({
		baseURL: process.env.BETTER_AUTH_URL,
		database: drizzleAdapter(db, { provider: "sqlite", schema }),
		emailAndPassword: { enabled: localMode(), disableSignUp: true },
		socialProviders: googleEnabled()
			? {
					google: {
						clientId: process.env.GOOGLE_CLIENT_ID ?? "",
						clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
						prompt: "select_account",
					},
				}
			: {},
		user: {
			validateUserInfo: ({ user, source }) => {
				if (
					source.method !== "oauth" ||
					source.oauth?.providerId !== "google" ||
					!allowed(user.email ?? "", user.emailVerified === true)
				)
					return { error: "access_denied" };
			},
		},
		account: { accountLinking: { enabled: false }, encryptOAuthTokens: true },
		databaseHooks: {
			user: {
				create: {
					before: async (u) =>
						allowed(u.email, u.emailVerified) ? { data: u } : false,
				},
			},
			session: {
				create: {
					before: async (s) =>
						isOwner(db, s.userId, true) ||
						(localMode() && localOwner(db, s.userId))
							? { data: s }
							: false,
				},
			},
		},
		onAPIError: { errorURL: "/login?error=denied" },
	});
}
let cached: ReturnType<typeof createAuth> | undefined;
export function auth() {
	if (!configured()) throw Error("Thiếu cấu hình đăng nhập");
	cached ??= createAuth();
	return cached;
}
export async function currentUser() {
	if (!configured()) return null;
	const session = await auth().api.getSession({ headers: await headers() });
	return session &&
		(isOwner(database(), session.user.id) ||
			(localMode() && localOwner(database(), session.user.id)))
		? session.user
		: null;
}
