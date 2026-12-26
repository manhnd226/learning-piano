import assert from "node:assert/strict";
import test from "node:test";
import { openDatabase } from "../src/server/database";
import { user } from "../src/server/schema";
import { getGoal, setGoal } from "../src/server/goal";
import { plan } from "../src/server/plan";

test("music goals stay private, drive practice and survive chapter rollback", (t) => {
	const db = openDatabase(":memory:");
	const previous = process.env.COURSE_RELEASE;
	t.after(() => {
		db.$client.close();
		if (previous === undefined) delete process.env.COURSE_RELEASE;
		else process.env.COURSE_RELEASE = previous;
	});
	process.env.COURSE_RELEASE = "8";
	db.insert(user)
		.values({ id: "me", email: "me@example.test", name: "Me" })
		.run();
	const target = { piece: "vet-sao", a: 1, b: 3, lesson: "113" };
	assert.ok(setGoal(db, "me", target));
	assert.equal(getGoal(db, "other"), null);
	for (const invalid of [
		{ a: 4 },
		{ a: 0 },
		{ b: 9 },
		{ lesson: "169" },
		{ piece: "missing" },
	]) {
		assert.equal(setGoal(db, "me", { ...target, ...invalid }), false);
	}
	const daily = plan(db, "me");
	assert.equal(daily.items[2].href, "/learn/113");
	assert.equal(daily.items[3].href, "/practice/vet-sao?a=1&b=3");
	plan(db, "me", { focus: "113" });
	plan(db, "me", { slot: 2, state: "done", href: "/learn/113" });
	process.env.COURSE_RELEASE = "2";
	const old = plan(db, "me");
	assert.equal(old.focus, "auto");
	assert.notEqual(old.items[2].href, "/learn/113");
	assert.equal(getGoal(db, "me"), null);
	assert.equal(setGoal(db, "me", target), false);
	process.env.COURSE_RELEASE = "7";
	assert.equal(plan(db, "me").items[2].state, "done");
	assert.deepEqual(getGoal(db, "me"), { ...target, title: "Vệt sao" });
	assert.ok(setGoal(db, "me", null));
	assert.equal(getGoal(db, "me"), null);
});
