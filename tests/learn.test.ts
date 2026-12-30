import { test } from "node:test";
import assert from "node:assert/strict";
import { course, versions, validate, release } from "../src/lib/learn/course";
import {
	entry,
	merge,
	status,
	today,
	type Entry,
} from "../src/lib/learn/progress";
import { meterOf } from "../src/lib/learn/meter";
import { Sequence, Timed, direction, targets } from "../src/lib/learn/trainer";
import type { InputEvent } from "../src/lib/midi";
import { key, motions, pose, span, whites } from "../src/lib/learn/hands";
import { append, records } from "../src/server/learning";
import { openDatabase } from "../src/server/database";
import { user } from "../src/server/schema";
function event(
	key: number,
	kind: InputEvent["kind"] = "down",
	value = 80,
): InputEvent {
	return { key, kind, value, channel: 1, sequence: 1, time: 0, source: "test" };
}
function done(n: number, step: number, version = course[n - 1].version): Entry {
	const l = course[n - 1],
		task = l.exercises[step - 1];
	const measured = step > 0 && task.kind !== "self";
	return entry.parse({
		lesson: l.id,
		version,
		step,
		id: crypto.randomUUID(),
		at: Date.now(),
		exercise: task?.id ?? null,
		hints: false,
		bpm: task?.kind === "pulse" ? 60 : null,
		source: !step ? "read" : measured ? "midi" : "self",
		hits: measured ? targets(task).length : null,
		errors: measured ? 0 : null,
		passed: true,
	});
}
test("188 lessons, 376 unique tasks, prerequisite order and release fallback", () => {
	const tasks = validate(course).flatMap((l) => l.exercises);
	assert.equal(new Set(tasks.map((t) => t.id)).size, 376);
	const broken = structuredClone(course);
	broken[2].requires = ["04"];
	assert.throws(() => validate(broken));
	assert.equal(release(broken, versions[0]), versions[0]);
	const rows = [done(7, 1, 1), done(7, 2, 1), done(7, 1, 2)];
	assert.ok(status(versions[0][6], rows).done);
	assert.equal(status(course[6], rows).step, 2);
	assert.equal(status(course[6], rows).reached, 2);
	assert.equal(status(versions[0][6], rows).reached, 3);
	assert.equal(status(course[6], []).reached, 0);
	assert.equal(status(course[6], rows).history.length, 3);
});
test("every exercise can be completed and its outcome passes validation", () => {
	const rows: Entry[] = [];
	for (const [i, l] of course.entries()) {
		assert.equal(today(rows).id, l.id);
		rows.push(done(i + 1, 0));
		for (const [j, t] of l.exercises.entries()) {
			const row = done(i + 1, j + 1);
			if (t.kind === "pulse") {
				const run = new Timed(t, 60);
				const notes = targets(t);
				const { pulse } = meterOf(t);
				const events = notes
					.flatMap((n) => [
						{ at: (n.tick / pulse) * 1000, e: event(n.pitch) },
						{ at: (n.end / pulse) * 1000 - 40, e: event(n.pitch, "up") },
					])
					.sort((a, b) => a.at - b.at);
				for (let beat = 0; beat < t.pattern.length; beat++) {
					run.beat(beat);
					for (const item of events.filter(
						(x) => Math.floor(x.at / 1000) === beat,
					))
						run.input(item.e, item.at);
				}
				const wrong = new Timed(t, 60);
				wrong.input(event(21), 0);
				assert.equal(wrong.finish().passed, false);
				assert.deepEqual(run.finish(), {
					hits: row.hits,
					errors: 0,
					passed: true,
				});
			} else if (t.kind !== "self") {
				const seq = new Sequence(t);
				const actions =
					t.kind === "pedal"
						? [
								event(60),
								event(64, "pedal"),
								event(60, "up"),
								event(64, "pedal", 0),
							]
						: t.pattern.flatMap((p) => [event(p), event(p, "up")]);
				const result = actions.map((e) => seq.input(e)).at(-1);
				assert.deepEqual(result, { hits: row.hits, errors: 0, passed: true });
			}
			rows.push(row);
		}
	}
	assert.equal(today(rows).completed, 188);
});
test("octave feedback, release, pedal order, and timed rest", () => {
	assert.match(direction(60, 48), /quãng tám.*sang phải/);
	assert.match(direction(60, 72), /quãng tám.*sang trái/);
	const seq = new Sequence(course[6].exercises[0]);
	seq.input(event(60));
	assert.equal(seq.index, 0);
	assert.equal(typeof seq.input(event(60, "up")), "object");
	const pedal = new Sequence(course[11].exercises[1]);
	pedal.input(event(60));
	assert.deepEqual(pedal.input(event(60, "up")), {
		hits: 0,
		errors: 1,
		passed: false,
	});
	const run = new Timed(course[18].exercises[0], 60);
	run.input(event(60), 0);
	run.beat(1);
	run.input(event(60, "up"), 1600);
	run.input(event(64), 2000);
	assert.equal(run.finish().passed, false);
	const long = new Timed(course[17].exercises[0], 60);
	long.input(event(60), 0);
	long.input(event(60, "up"), 500);
	long.input(event(62), 2000);
	assert.equal(long.finish().passed, false);
});
test("no MIDI scores for self checks, no hints on blind checks", () => {
	assert.equal(entry.safeParse({ ...done(2, 1), hits: 1 }).success, false);
	assert.equal(entry.safeParse({ ...done(7, 2), hints: true }).success, false);
	assert.equal(entry.safeParse({ ...done(7, 2), version: 12 }).success, false);
	assert.equal(entry.safeParse({ ...done(24, 2), bpm: null }).success, false);
});
test("distinct devices, retries, history and account isolation in SQLite", () => {
	const db = openDatabase(":memory:");
	try {
		for (const id of ["a", "b"])
			db.insert(user)
				.values({ id, name: id, email: `${id}@example.org` })
				.run();
		const first = done(1, 1),
			second = done(1, 2);
		assert.ok(append(db, "a", second));
		assert.ok(append(db, "a", first));
		assert.ok(append(db, "a", second));
		assert.equal(append(db, "a", { ...second, source: "touch" }), false);
		assert.ok(append(db, "b", first));
		assert.equal(records(db, "b").length, 1);
		const old = records(db, "a");
		assert.equal(old.length, 2);
		const replay = merge(old, [second, done(1, 0)]);
		assert.equal(replay.length, 3);
		assert.equal(today(replay).completed, 1);
		assert.equal(today(replay).id, "02");
		assert.equal(status(course[0], replay).step, 1);
	} finally {
		db.$client.close();
	}
});

test("Hoạt hình bàn tay nhấn đúng nốt của bài và luôn nằm trong khung nhìn", () => {
	// Lesson 21 gives each hand its own exercise.
	const notes = (id: string, hand: string) => {
		const l = course.find((l) => l.id === id) ?? course[0];
		const task = id === "21" && hand === "T" ? l.exercises[1] : l.exercises[0];
		return targets(task)
			.filter((n) => task.hand !== "TP" || n.hand === hand)
			.map((n) => n.pitch);
	};
	let shown = 0;
	for (const l of course)
		for (const m of motions(l.id)) {
			shown++;
			const pressed: number[] = [];
			let held = -1;
			m.steps.forEach((s, i) => {
				const finger = s.press.indexOf(1) + 1;
				const at = finger ? key(m.hand, s, finger) : -1;
				// A key kept down while the hand travels sounds only once.
				if (at >= 0 && at !== held) pressed.push(whites[at].pitch);
				held = at;
				for (const ms of [0, s.move / 2, s.move]) {
					const p = pose(m.steps, i, ms);
					assert.ok(
						p.base >= m.from && p.base + 5 <= m.from + span,
						`${l.id} ${m.id} ra ngoài khung`,
					);
				}
				if (s.lift || s.away) assert.equal(finger, 0);
			});
			assert.ok(m.from + span <= whites.length);
			if (m.id === "far")
				assert.equal(Math.abs(pressed[1] - pressed[0]), 12, l.id);
			else assert.deepEqual(pressed, notes(l.id, m.hand), `${l.id} ${m.id}`);
		}
	assert.equal(shown, 16);
});
