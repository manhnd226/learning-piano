import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { empty, receive } from "../src/lib/midi";
import { localMode } from "../src/server/mode";
import { openDatabase } from "../src/server/database";
import {
	allowed,
	allowedEmails,
	isOwner,
	localOwner,
} from "../src/server/owner";
import { account, user, owner } from "../src/server/schema";

test("Màu khớp DESIGN.md và phát hiện thay đổi", () => {
	const { colors } = parse(readFileSync("DESIGN.md", "utf8").split("---")[1]);
	const css = readFileSync("src/app/globals.css", "utf8").toLowerCase();
	const valid = (s: string) =>
		Object.entries(colors).every(([key, value]) =>
			s.includes(`--color-${key}: ${value};`.toLowerCase()),
		);
	assert(valid(css));
	assert(!valid(css.replace("--color-primary:", "--color-missing:")));
});
test("email/password chỉ chạy trên loopback local và test", () => {
	const base = {
		APP_ENV: "local",
		NODE_ENV: "development",
		BETTER_AUTH_URL: "http://localhost:3100",
	} as const;
	assert(localMode(base));
	assert(localMode({ ...base, APP_ENV: "test", NODE_ENV: "test" }));
	assert(!localMode({ ...base, NODE_ENV: "production" }));
	assert(!localMode({ ...base, BETTER_AUTH_URL: "https://piano.example.com" }));
	assert(!localMode({ ...base, APP_ENV: "production" }));
});
test("chủ tài khoản được ghim theo sub", async (t) => {
	const db = openDatabase(":memory:");
	t.after(() => db.$client.close());
	const email = "owner@example.com";
	process.env.ALLOWED_EMAIL = email;
	assert(!allowed(email, true, ""));
	assert(!allowed(email, false));
	assert(!allowed("guest@example.com", true));
	db.insert(user)
		.values({ id: "1", email, name: "P", emailVerified: true })
		.run();
	db.insert(account)
		.values({ id: "1", userId: "1", accountId: "abc", providerId: "google" })
		.run();
	assert(!localOwner(db, "1"));
	assert(!isOwner(db, "1"));
	await Promise.all([1, 2].map(async () => assert(isOwner(db, "1", true))));
	assert.equal(db.select().from(owner).all().length, 1);
	db.update(account).set({ accountId: "different" }).run();
	assert(!isOwner(db, "1", true));
	assert(!isOwner(db, "2", true));
});
test("nhiều email được phép, mỗi người một tài khoản riêng", (t) => {
	const db = openDatabase(":memory:");
	const before = process.env.ALLOWED_EMAIL;
	t.after(() => {
		db.$client.close();
		if (before === undefined) delete process.env.ALLOWED_EMAIL;
		else process.env.ALLOWED_EMAIL = before;
	});
	process.env.ALLOWED_EMAIL = "A@example.com, b@example.com,\n,a@example.com";
	assert.deepEqual(allowedEmails(), ["a@example.com", "b@example.com"]);
	assert.deepEqual(allowedEmails(""), []);
	for (const partial of ["example.com", "a@example.com,b@example.com", ""])
		assert(!allowed(partial, true));
	for (const id of ["a", "b", "c"]) {
		db.insert(user)
			.values({ id, email: `${id}@example.com`, name: id, emailVerified: true })
			.run();
		db.insert(account)
			.values({ id, userId: id, accountId: `sub-${id}`, providerId: "google" })
			.run();
	}
	assert(isOwner(db, "a", true));
	assert(isOwner(db, "b", true));
	assert(isOwner(db, "a"));
	assert(!isOwner(db, "c", true));
	assert.equal(db.select().from(owner).all().length, 2);
	// Removing an address blocks open sessions without touching its data.
	process.env.ALLOWED_EMAIL = "a@example.com";
	assert(!isOwner(db, "b"));
	assert(isOwner(db, "a"));
	assert.equal(db.select().from(owner).all().length, 2);
});
test("MIDI nhiều kênh, Note On lực 0, pedal và hợp âm", () => {
	let s = empty;
	for (const key of [60, 63, 67]) s = receive(s, [145, key, 78]);
	assert.equal(s.chords, 1);
	assert(s.middle);
	s = receive(s, [145, 60, 0]);
	assert.deepEqual(s.held, [63, 67]);
	s = receive(s, [177, 64, 127]);
	assert(s.pedal);
	s = receive(s, [177, 64, 0]);
	assert(!s.pedal);
	assert.equal(receive(s, [177, 123, 0]).held.length, 0);
});
