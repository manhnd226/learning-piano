import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/lib/library/catalog";
import { songs } from "../src/lib/library/songs";
import { personal } from "../src/lib/library/model";
import type { Db } from "../src/server/database";
import {
	describeScreen,
	readPosition,
	readSheet,
	screenInput,
} from "../src/server/screen";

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
test("position names the waiting note, the next note and the wrong key", () => {
	const piece = pieces.find((p) => p.id === "binh-minh");
	assert.ok(piece);
	const start = piece.music.measures[1].start;
	assert.equal(
		readPosition(piece.music, { tick: start, wanted: [67], hand: "P" }),
		"Vị trí của người học: đang chờ ở ô 2, vị trí 1: tay phải G4 ngón 5.",
	);
	assert.match(
		readPosition(piece.music, { tick: start + 10, hand: "P" }),
		/kế tiếp ở ô 2, vị trí 2: tay phải E4/,
	);
	assert.match(
		readPosition(piece.music, { tick: 99999, wanted: [] }),
		/hết đoạn/,
	);
	const view = screenInput.parse({
		path: "/practice/binh-minh",
		tick: start,
		wanted: [67],
		wrong: 65,
		keys: [65],
	});
	assert.match(
		describeScreen(db, "me", view) ?? "",
		/vừa bấm nhầm F4\. Đang giữ phím F4/,
	);
	const hidden = describeScreen(db, "me", { ...view, path: `/practice/${id}` });
	assert.doesNotMatch(hidden ?? "", /G4|F4/);
	assert.match(
		describeScreen(db, "me", { path: "/learn/09", step: 1, tick: 480 }) ?? "",
		/bước 2\/3/,
	);
});
