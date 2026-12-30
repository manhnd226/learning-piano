import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { localMode } from "../src/server/mode";
import { allowedEmails } from "../src/server/owner";
import { openDatabase } from "../src/server/database";
import { account, user, session } from "../src/server/schema";

async function seed() {
	const emails = allowedEmails();
	const password = process.env.LOCAL_PASSWORD;
	if (!localMode() || !emails.length || !password || password.length < 12)
		throw Error(
			"Cần môi trường local/test, URL loopback, ALLOWED_EMAIL và mật khẩu từ 12 ký tự.",
		);
	const hash = await hashPassword(password);
	const db = openDatabase();
	db.transaction((tx) => {
		for (const email of emails) {
			const existing = tx
				.select()
				.from(user)
				.where(eq(user.email, email))
				.get();
			const id = existing?.id ?? randomUUID();
			if (!existing)
				tx.insert(user)
					.values({ id, name: "Người học", email, emailVerified: false })
					.run();
			const credential = tx
				.select()
				.from(account)
				.where(eq(account.userId, id))
				.all()
				.find((a) => a.providerId === "credential");
			if (credential)
				tx.update(account)
					.set({ password: hash })
					.where(eq(account.id, credential.id))
					.run();
			else
				tx.insert(account)
					.values({
						id: randomUUID(),
						providerId: "credential",
						accountId: id,
						userId: id,
						password: hash,
					})
					.run();
			tx.delete(session).where(eq(session.userId, id)).run();
		}
	});
	db.$client.close();
}
seed().catch((e) => {
	console.error(e.message);
	process.exitCode = 1;
});
