import assert from "node:assert/strict";
import { test } from "node:test";
import { course, versions } from "../src/lib/learn/course";
import type { Exercise } from "../src/lib/learn/foundation";
import { compose, counted, meter, meterOf, read } from "../src/lib/learn/meter";
import { tunes } from "../src/lib/learn/rhythm";
import { Timed, targets } from "../src/lib/learn/trainer";
import { songs } from "../src/lib/library/songs";
import type { InputEvent } from "../src/lib/midi";

const lessons = course.filter((l) => Number(l.id) > 168);
const task = (id: string) => {
	const found = lessons.flatMap((l) => l.exercises).find((e) => e.id === id);
	assert.ok(found, id);
	return found;
};
type Played = { pitch: number; from: number; to: number };
const written = (e: Exercise): Played[] =>
	targets(e).map((n) => ({ pitch: n.pitch, from: n.tick, to: n.end - 30 }));
/** Plays a list of notes, in ticks, through the same path as the exercise page. */
function perform(e: Exercise, bpm: number, notes: Played[], shift = 0) {
	const { pulse } = meterOf(e);
	const ms = (tick: number) => ((tick / pulse) * 60000) / bpm + shift;
	const run = new Timed(e, bpm);
	const event = (pitch: number, kind: "down" | "up"): InputEvent => ({
		source: "test",
		sequence: 0,
		time: 0,
		channel: 1,
		kind,
		key: pitch,
		value: 80,
	});
	const events = [
		...e.pattern.map((_, i) => ({
			at: (i * 60000) / bpm,
			order: 1,
			go: () => run.beat(i),
		})),
		...notes.flatMap((n) => [
			{
				at: ms(n.to),
				order: 0,
				go: () => run.input(event(n.pitch, "up"), ms(n.to)),
			},
			{
				at: ms(n.from),
				order: 2,
				go: () => run.input(event(n.pitch, "down"), ms(n.from)),
			},
		]),
	].sort((a, b) => a.at - b.at || a.order - b.order);
	for (const { go } of events) go();
	return run.finish();
}

test("20 bài tiết tấu đứng ngay sau bài 44 và không đổi các bản cũ", () => {
	const ids = course.map((l) => l.id);
	assert.equal(lessons.length, 20);
	assert.deepEqual(ids.slice(43, 45), ["44", "169"]);
	assert.deepEqual(ids.slice(63, 65), ["188", "45"]);
	assert.deepEqual(
		versions.map((v) => v.length),
		[24, 24, 44, 68, 92, 112, 144, 168, 188],
	);
	assert.ok(!versions[7].some((l) => l.exercises.some((e) => e.meter)));
});
test("Chơi đúng thì đạt ở mọi tốc độ, kể cả khi lệch đều 60 ms", () => {
	for (const e of lessons.flatMap((l) => l.exercises))
		for (const bpm of [40, e.bpm ?? 60, 80])
			for (const shift of [-60, 0, 60]) {
				const total = targets(e).length;
				assert.deepEqual(
					perform(e, bpm, written(e), shift),
					{ hits: total, errors: 0, passed: true },
					`${e.id} ${bpm} BPM ${shift} ms`,
				);
			}
});
test("Lỗi tiết tấu điển hình bị phát hiện ở mọi tốc độ", () => {
	const beat = 480;
	// Moves every note found at one place inside the beat to another place.
	const move = (e: Exercise, from: number, to: number) => {
		const { pulse } = meterOf(e);
		return written(e).map((n) => {
			const at = n.from;
			return at % pulse === from
				? {
						...n,
						from: at - from + to,
						to: Math.max(n.to, at - from + to + 60),
					}
				: n;
		});
	};
	for (const bpm of [40, 60, 80]) {
		const fails = (id: string, notes: Played[], why: string) =>
			assert.equal(
				perform(task(id), bpm, notes).passed,
				false,
				`${id} ở ${bpm} BPM: ${why}`,
			);
		fails("172-1", move(task("172-1"), beat / 2, 0), "vào trúng phách");
		fails("174-1", move(task("174-1"), beat / 2, 0), "bỏ chấm dôi");
		fails("179-1", move(task("179-1"), beat, 360), "chia đôi phách 6/8");
		fails("182-1", move(task("182-1"), 360, 240), "chấm dôi thành hai nốt đều");
		fails(
			"185-1",
			move(task("185-1"), 160, 120).map((n) =>
				n.from % beat === 320 ? { ...n, from: n.from - 80 } : n,
			),
			"chùm ba thành hai nhanh một dài",
		);
	}
	// Restriking a tie, holding through a rest, cutting a dotted note short.
	const tied = written(task("173-1"));
	const long = tied.findIndex((n) => n.to - n.from > 1000);
	const middle = { ...tied[long], from: 4 * beat };
	assert.equal(perform(task("173-1"), 60, [...tied, middle]).passed, false);
	const rest = written(task("171-1")).map((n) => ({ ...n, to: n.to + 200 }));
	assert.equal(perform(task("171-1"), 60, rest).passed, false);
	const short = written(task("174-1")).map((n) => ({
		...n,
		to: Math.min(n.to, n.from + 300),
	}));
	assert.equal(perform(task("174-1"), 60, short).passed, false);
	// A light, slightly early release before a rest is fine.
	const light = written(task("171-1")).map((n) => ({
		...n,
		to: n.to - n.from < beat ? n.from + 120 : n.to,
	}));
	assert.equal(perform(task("171-1"), 60, light).passed, true);
});
test("Đoạn trích trùng khớp bản nhạc trong thư viện", () => {
	assert.equal(tunes.length, 20);
	for (const [i, tune] of tunes.entries()) {
		const piece = songs.find((s) => s.id === tune.id);
		if (!tune.exact) continue;
		assert.ok(piece, tune.id);
		assert.equal(piece.title, tune.title);
		assert.equal(Math.round(piece.music.measures[0].bpm), tune.bpm);
		const { start } = piece.music.measures[tune.a - 1];
		const { end, beats, unit } = piece.music.measures[tune.b - 1];
		const e = lessons[i].exercises[1];
		assert.deepEqual([meterOf(e).beats, meterOf(e).unit], [beats, unit]);
		assert.deepEqual(
			targets(e).map((n) => [n.pitch, n.tick, n.end]),
			piece.music.notes
				.filter((n) => n.hand === "P" && n.tick >= start && n.tick < end)
				.map((n) => [n.pitch, n.tick - start, n.end - start]),
			tune.id,
		);
	}
});
test("Số ngón vừa tay: hai nốt khác phím không dùng cùng ngón, hướng ngón khớp hướng nốt", () => {
	for (const e of lessons.flatMap((l) => l.exercises)) {
		const notes = targets(e);
		for (const [i, n] of notes.entries()) {
			assert.ok(n.finger && n.finger >= 1 && n.finger <= 5, e.id);
			const prev = notes[i - 1];
			if (!prev?.finger) continue;
			const where = `${e.id} nốt ${i}`;
			if (prev.pitch === n.pitch) continue;
			assert.notEqual(prev.finger, n.finger, where);
			assert.equal(n.pitch > prev.pitch, n.finger > prev.finger, where);
			assert.ok(Math.abs(n.pitch - prev.pitch) <= 12, where);
		}
	}
});
test("Đọc tiết tấu, cách đếm và báo lỗi ký hiệu sai", () => {
	const four = meter(4);
	const said = (text: string, fingers: string, m = four) => {
		const { part, pattern } = compose("x", text, fingers, m);
		return pattern
			.map((_, i) =>
				counted(part, i, m)
					.map((c) => c.count + (c.note ? "" : c.held ? "-" : "x"))
					.join(" "),
			)
			.join(", ");
	};
	assert.equal(
		said(
			"C4:.5 D4:.5 E4:t F4:t G4:t C4:.25 D4:.25 E4:.25 F4:.25 r",
			"123451234",
		),
		"1 &, 2 la li, 3 e & a, 4x",
	);
	assert.equal(said("C4:1.5 D4:.5 r:.5 E4:1.5", "123"), "1, 2- &, 3x &, 4-");
	assert.equal(
		said("C4:.5 D4:.5 E4:.5 C4:.75 D4:.25 E4:.5", "123123", meter(6, 8)),
		"1 la li, 2 ta li",
	);
	assert.throws(() => read("C4 D4 E4", four));
	assert.throws(() => read("C4:.3 D4:3.7", four));
	assert.throws(() => read("C4:2~ D4:2", four));
	assert.throws(() => compose("x", "C4:4", "12", four));
});
