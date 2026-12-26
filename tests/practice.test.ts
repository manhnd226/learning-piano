import { test } from "node:test";
import assert from "node:assert/strict";
import { score, compile, ppq } from "../src/lib/practice/score";
import {
	Judge,
	Round,
	Transport,
	defaults,
	section,
} from "../src/lib/practice/engine";
import { attempt } from "../src/lib/practice/attempt";
import { openDatabase } from "../src/server/database";
import { user, attempts } from "../src/server/schema";
import { storeAttempt } from "../src/server/practice";

test("8 hits, 2 missed, 2 extra give 8/12, deterministic and no double match", () => {
	const notes = section(defaults).targets.slice(0, 10);
	for (let i = 0; i < 2; i++) {
		const j = new Judge(notes, false);
		for (const n of notes.slice(0, 8))
			j.down(n.pitch, score.milliseconds(n.tick), 1, n.bar);
		j.down(60, 0, 1, 1);
		j.down(89, 0, 1, 1);
		assert.equal(j.expire(20000, 1), 2);
		assert.deepEqual(j.summary(), {
			hits: 8,
			misses: 2,
			extras: 2,
			accuracy: 67,
			timing: 0,
			release: null,
			early: 0,
			late: 0,
			worst: 1,
		});
	}
	assert.equal(new Judge([], false).summary().accuracy, null);
});
test("pickup, tied notes, rests, repeat expansion and tempo changes share the same tick map", () => {
	const song = compile([
		{ pickup: 1, P: [[1, [60], [], "start"]], T: [[1, []]] },
		{ bpm: 60, P: [[4, [60], [], "stop"]], T: [[4, []]] },
		{ repeat: 2, P: [[4, [64]]], T: [[4, []]] },
	]);
	assert.equal(song.notes.length, 3);
	assert.equal(song.notes[0].end, 5 * ppq);
	assert.equal(song.milliseconds(5 * ppq), 4750);
	assert.equal(song.position(4750), 5 * ppq);
	assert.equal(song.measures[3].pass, 2);
	assert.match(song.xml, /<tied type="stop"/);
	assert.throws(() => compile([{ P: [[4, [61]]], T: [[4, []]] }]), /ô nhịp 1/);
});
test("reverse-order chord in wait mode, repeated A–B and independent accompaniment", () => {
	for (let loop = 0; loop < 3; loop++) {
		const r = new Round({ ...defaults, a: 4, b: 4, loop: true });
		assert.equal(r.segment.audio.length, 1);
		assert.equal(r.segment.targets.length, 3);
		r.judge.down(62, 5000, 1, 4);
		const tick = r.tick(5000);
		r.judge.down(64, 8000, 1, 4);
		assert.equal(r.tick(9000), tick);
		r.judge.down(60, 25000, 1, 4);
		assert.equal(r.tick(25000), 16 * ppq);
		assert.equal(r.judge.summary().accuracy, 100);
		assert.equal(r.judge.summary().timing, null);
	}
});
test("flow mode runs in time, stops at a missing note and continues from it", () => {
	const settings = { ...defaults, mode: "flow" as const, b: 1 };
	const r = new Round(settings);
	r.clock.start(1000);
	assert.equal(r.tick(9000), 0);
	r.judge.down(60, 0, 1, 1);
	r.advance(9000);
	assert.equal(r.tick(9375), ppq / 2);
	assert.equal(r.judge.early(62, r.clock.time(9375), 1), true);
	assert.equal(r.judge.early(62, r.clock.time(9650), 1), false);
	assert.equal(r.holding(9700), false);
	assert.equal(r.holding(9750), true);
	assert.equal(r.tick(20000), ppq);
	r.clock.pause(20000);
	r.clock.start(30000);
	assert.equal(r.tick(31000), ppq);
	r.judge.down(62, 0, 1, 1);
	r.advance(31000);
	assert.equal(r.tick(31375), 1.5 * ppq);
	r.judge.down(64, 0, 1, 1);
	r.advance(31750);
	assert.equal(r.tick(33250), 4 * ppq);
	const result = r.judge.summary();
	assert.equal(result.accuracy, 100);
	assert.equal(result.timing, null);
	assert.ok(
		attempt.safeParse({
			settings,
			result,
			source: "touch",
			clientId: crypto.randomUUID(),
			version: 1,
			arrangement: "binh-minh",
		}).success,
	);
});
test("pause and resume, 50 to 100 percent preserves position", () => {
	const t = new Transport(0, 0.5);
	t.start(100);
	t.speed(1600, 1);
	assert.equal(t.time(1600), 750);
	t.pause(2350);
	assert.equal(t.time(15000), 1500);
	t.start(16000);
	assert.equal(t.time(16750), 2250);
});
test("timing window scales with tempo, release is separate, repeated pitches narrow the window", () => {
	const targets = section(defaults).targets;
	const j = new Judge(targets, false);
	assert.equal(j.expire(75, 0.5), 0);
	assert.equal(j.down(60, 75, 0.5, 1), 150);
	j.up(60, 720, 0.5);
	assert.equal(j.down(62, 700, 0.5, 1), -100);
	assert.equal(j.summary().timing, 125);
	assert.equal(j.summary().release, 210);
	assert.equal(j.expire(1576, 0.5), 1);
	const repeated = new Judge([targets[0], { ...targets[0], tick: 128 }], false);
	assert.equal(repeated.expire(101, 1), 1);
	assert.equal(repeated.down(60, 110, 1, 1), -90);
});
test("versioned payload validation, duplicate submit, conflicting payload and owner isolation", () => {
	const db = openDatabase(":memory:");
	try {
		for (const id of ["a", "b"])
			db.insert(user)
				.values({ id, name: id, email: `${id}@example.org` })
				.run();
		const settings = { ...defaults, mode: "tempo" as const, b: 1 };
		const j = new Judge(section(settings).targets, false);
		j.expire(5000, 1);
		const data = attempt.parse({
			settings,
			result: j.summary(),
			source: "touch",
			clientId: crypto.randomUUID(),
			version: 1,
			arrangement: "binh-minh",
		});
		for (const bad of [
			{ settings: { ...settings, a: 0 } },
			{ userId: "x" },
			{ result: { ...data.result, hits: 123 } },
		])
			assert.equal(attempt.safeParse({ ...data, ...bad }).success, false);
		assert.ok(storeAttempt(db, "a", data));
		assert.ok(storeAttempt(db, "a", data));
		assert.equal(storeAttempt(db, "a", { ...data, source: "midi" }), false);
		assert.ok(storeAttempt(db, "b", data));
		assert.equal(db.select().from(attempts).all().length, 2);
	} finally {
		db.$client.close();
	}
});
