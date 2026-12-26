import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/lib/library/catalog";
import { songs } from "../src/lib/library/songs";
import { personal } from "../src/lib/library/model";
import type { Db } from "../src/server/database";
import { describeScreen, readSheet, screenInput } from "../src/server/screen";

const pieces = [...catalog, ...songs];
const id = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const db = {
	select: () => ({
		from: () => ({
			where: () => ({
				get: () => ({
					payload: JSON.stringify({ ...pieces[0], id, title: "Bản riêng" }),
				}),
			}),
		}),
	}),
} as unknown as Db;

test("sheet text stays bounded and follows the current bar", () => {
	for (const { music, id } of pieces) {
		assert.ok(!personal(id));
		const total = music.measures.length;
		const text = readSheet(music, { bar: total });
		const bars = [...text.matchAll(/^Ô (\d+) \(/gm)].map((m) => Number(m[1]));
		assert.ok(bars.length > 0 && bars.length <= 12, id);
		assert.ok(text.length < 16000, `${id} ${text.length}`);
	}
	assert.match(readSheet(pieces[0].music, { from: 900, to: 2 }), /Nốt của ô/);
});
test("personal notes and title need a separate permission", () => {
	const path = `/practice/${id}`;
	assert.ok(personal(id));
	const hidden = describeScreen(db, "me", { path });
	assert.ok(hidden);
	assert.doesNotMatch(hidden, /Bản riêng|Tay phải:/);
	assert.match(
		describeScreen(db, "me", { path, notes: true }) ?? "",
		/Bản riêng/,
	);
});
test("screen input accepts only known pages and describes each one", () => {
	for (const path of ["/", "/learn", "/library", "/tutor", "/setup"])
		assert.ok(describeScreen(db, "me", screenInput.parse({ path })), path);
	const lesson = describeScreen(db, "me", { path: "/learn/09", step: 1 });
	assert.match(lesson ?? "", /Bài tập 1.*[\s\S]*Các bước/);
	assert.equal(describeScreen(db, "me", { path: "/learn/999" }), null);
	for (const bad of [
		{ path: "/login" },
		{ path: "/practice/../x" },
		{ path: "/", prompt: "x" },
		{ path: "/learn/09", step: 9 },
	])
		assert.ok(!screenInput.safeParse(bad).success);
});
