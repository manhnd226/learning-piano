import { meterOf } from "../src/lib/learn/meter";
import assert from "node:assert/strict";
import test from "node:test";
import { course } from "../src/lib/learn/course";
import { normalize } from "../src/lib/midi";
import {
	groups,
	Trial,
	section,
	sampleRange,
	sampleKeys,
} from "../src/lib/tutor/lesson";
import { describe, parseCall } from "../src/lib/tutor/live-tools";
import {
	lessonTools,
	liveConsent,
	promptFor,
} from "../src/server/lesson-context";
import { liveBody } from "../src/server/gemini";

function send(trial: Trial, key: number, down = true) {
	const event = normalize([down ? 144 : 128, key, 85], "test", 1, 0);
	assert.ok(event);
	trial.input(event);
}
test("unscored rehearsal covers every pitched exercise and preserves sample boundaries", () => {
	for (const task of course.flatMap((l) => l.exercises)) {
		const steps = groups(task);
		if (task.kind === "self") {
			assert.equal(steps.length, 0);
			continue;
		}
		if (task.kind === "pedal") continue;
		assert.ok(steps.length > 0, task.id);
		const trial = new Trial(steps, false);
		for (const [i, g] of steps.entries()) {
			assert.equal(trial.index, i);
			const range = section(steps.length, i);
			assert.ok(
				range.start <= i && i < range.end && range.end - range.start <= 2,
			);
			const { first, stop, notes } = sampleRange(
				task,
				steps,
				range.start,
				range.end,
			);
			assert.ok(
				notes.length && notes.every((n) => first <= n.tick && n.tick < stop),
				task.id,
			);
			for (const key of [...g.keys].reverse()) send(trial, key);
			assert.equal(trial.index, i);
			for (const key of g.keys) send(trial, key, false);
		}
		assert.ok(trial.done, task.id);
		assert.equal(trial.errors, 0);
	}
});
test("a chord requires overlap and retries after a wrong octave", () => {
	const t = new Trial([{ tick: 0, keys: [60, 64], cue: "" }], false);
	send(t, 48);
	assert.match(t.feedback, /quãng tám/);
	send(t, 48, false);
	send(t, 60);
	send(t, 60, false);
	assert.equal(t.errors, 2);
	assert.ok(!t.done);
	send(t, 64);
	send(t, 60);
	send(t, 64, false);
	send(t, 60, false);
	assert.ok(t.done);
});
test("pedal follows the four separate physical actions", () => {
	const trial = new Trial(groups(course[11].exercises[1]), true);
	for (const msg of [
		[144, 60, 90],
		[176, 64, 127],
		[128, 60, 0],
		[176, 64, 0],
	]) {
		const event = normalize(msg, "test", 1, 0);
		assert.ok(event);
		trial.input(event);
	}
	assert.ok(trial.done);
	assert.equal(trial.errors, 0);
});
test("lesson Live uses bounded server-authored context and an allowlist of tools", () => {
	const ctx = { lesson: "06", step: 2, group: 1, errors: 2 };
	assert.ok(
		liveConsent.safeParse({ consent: true, lessonContext: ctx }).success,
	);
	for (const bad of [
		{ midi: [60] },
		{ errors: -1 },
		{ group: 64 },
		{ prompt: "private" },
		{ step: 3 },
	]) {
		assert.ok(
			!liveConsent.safeParse({
				consent: true,
				lessonContext: { ...ctx, ...bad },
			}).success,
		);
	}
	assert.equal(promptFor({ ...ctx, group: 4 }), null);
	assert.equal(promptFor({ ...ctx, lesson: "999" }), null);
	const prompt = promptFor(ctx);
	assert.ok(prompt);
	const setup = liveBody(
		"gemini-test",
		0,
		prompt,
		lessonTools(ctx),
	).bidiGenerateContentSetup;
	assert.deepEqual(
		setup.tools?.[0].functionDeclarations.map((f) => f.name),
		["point_at", "play_sample", "propose"],
	);
	assert.match(setup.systemInstruction.parts[0].text, /ngón giữa/);
	const pedal = course[11].exercises.findIndex((e) => e.kind === "pedal");
	assert.deepEqual(
		lessonTools({ lesson: "12", step: pedal + 1, group: 0, errors: 0 }).map(
			(f) => f.name,
		),
		["point_at", "propose"],
	);
	const self = course.find((l) => l.exercises[0].kind === "self");
	assert.ok(self);
	assert.deepEqual(lessonTools({ ...ctx, lesson: self.id, step: 1 }), []);
	assert.deepEqual(parseCall("play_sample", { speed: "slow" }), {
		name: "play_sample",
		bpm: 40,
	});
	for (const [name, args] of [
		["click", { selector: "button" }],
		["point_at", { target: "constructor" }],
		["point_at", null],
		["play_sample", { speed: 400 }],
		["propose", { action: "complete" }],
	])
		assert.equal(parseCall(name, args), null);
});
test("Live state reports the judged result without raw key numbers", () => {
	const trial = new Trial(groups(course[8].exercises[0]), false);
	send(trial, 72);
	const text = describe(trial);
	assert.match(text, /^\[Trạng thái\] Bước 1\/3/);
	assert.match(text, /Số lỗi: 1/);
	assert.match(text, /Ứng dụng vừa báo/);
	assert.doesNotMatch(text, /\b(60|72)\b/);
});

test("demo markers go dark on rests and persist through held beats", () => {
	for (const l of course)
		for (const task of l.exercises) {
			if (task.kind !== "pulse") continue;
			const steps = groups(task);
			const { notes, stop } = sampleRange(task, steps, 0, steps.length);
			assert.deepEqual(sampleKeys(notes, -1), []);
			assert.deepEqual(sampleKeys(notes, stop), []);
			task.pattern.forEach((pitch, index) => {
				const active = sampleKeys(notes, index * meterOf(task).pulse);
				if (pitch === 0) assert.deepEqual(active, [], task.id);
				if (pitch === -1) assert.ok(active.length, task.id);
				if (pitch > 0) assert.ok(active.includes(pitch), task.id);
			});
		}
});
test("layered MIDI waits for the final note off and ignores unrelated channel clears", () => {
	const trial = new Trial([{ tick: 0, keys: [60], cue: "" }], false);
	for (const msg of [
		[144, 60, 85],
		[145, 60, 85],
		[178, 123, 0],
		[128, 60, 0],
	]) {
		const event = normalize(msg, "test", 1, 0);
		assert.ok(event);
		trial.input(event);
	}
	assert.ok(!trial.done);
	const release = normalize([145, 60, 0], "test", 1, 0);
	assert.ok(release);
	trial.input(release);
	assert.ok(trial.done);
});
test("layered MIDI pedal and keys advance only once per physical action", () => {
	const trial = new Trial(groups(course[11].exercises[1]), true);
	for (const [status, key, value] of [
		[144, 60, 90],
		[176, 64, 127],
		[128, 60, 0],
		[176, 64, 0],
	])
		for (const channel of [0, 1]) {
			const event = normalize([status + channel, key, value], "test", 1, 0);
			assert.ok(event);
			trial.input(event);
		}
	assert.ok(trial.done);
	assert.equal(trial.errors, 0);
});
