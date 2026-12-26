import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { advise, reviews } from "../src/lib/tutor/coach";
import { command } from "../src/lib/tutor/commands";
import { course } from "../src/lib/learn/course";
import type { Entry } from "../src/lib/learn/progress";
import { defaults, Judge, section } from "../src/lib/practice/engine";
import type { Attempt } from "../src/lib/practice/attempt";
import { openDatabase } from "../src/server/database";
import { user } from "../src/server/schema";
import { plan } from "../src/server/plan";
import { storeAttempt } from "../src/server/practice";
import { preference } from "../src/server/library";
import {
	question,
	service,
	reserve,
	liveBody,
	chatBody,
	generate,
} from "../src/server/gemini";
function attempt(accuracy = 100, timing = 45): Attempt {
	return {
		arrangement: "binh-minh",
		version: 1,
		clientId: randomUUID(),
		source: "midi",
		settings: { ...defaults, mode: "tempo", bpm: 60 },
		result: {
			accuracy,
			hits: accuracy / 10,
			misses: 10 - accuracy / 10,
			early: 0,
			late: 0,
			worst: accuracy === 100 ? null : 2,
			extras: 0,
			release: 80,
			timing,
		},
	};
}
function setup() {
	const db = openDatabase(":memory:");
	db.insert(user)
		.values({ id: "me", name: "private", email: "private@localhost.test" })
		.run();
	return db;
}
test("Only compare matching conditions and valid samples", () => {
	const a = attempt(),
		b = attempt();
	assert.equal(advise([a, b], 80)?.settings.bpm, 65);
	assert.equal(advise([a, b], 62)?.settings.bpm, 62);
	assert.equal(advise([attempt(100, 110), b], 80)?.settings.bpm, 60);
	assert.equal(advise([attempt(100, 100), b], 80)?.settings.bpm, 60);
	for (const patch of [
		{ bpm: 50 },
		{ a: 2 },
		{ hand: "T" as const },
		{ mode: "wait" as const },
		{ mode: "listen" as const },
		{ fall: false },
	]) {
		assert.equal(
			advise([a, { ...b, settings: { ...b.settings, ...patch } }], 80)?.settings
				.bpm,
			60,
		);
	}
	assert.equal(advise([a, { ...b, source: "touch" }], 80)?.settings.bpm, 60);
	assert.equal(advise([{ ...a, result: { ...a.result, hits: 7 } }], 80), null);
	assert.equal(
		advise([{ ...a, result: { ...a.result, timing: null } }], 80),
		null,
	);
	const slow = advise([attempt(60), attempt(50)], 80);
	assert.equal(slow?.settings.bpm, 54);
	assert.equal(slow?.settings.a, 2);
	assert.equal(slow?.settings.b, 2);
	assert.equal(slow?.settings.loop, true);
});
test("Separate timing and coordination for simultaneous written parts", () => {
	const judge = new Judge(
		section({ ...defaults, hand: "both" }).targets,
		false,
	);
	judge.down(60, 10, 1, 1);
	judge.down(48, 40, 1, 1);
	assert.equal(judge.summary().coordination, 30);
	assert.equal(judge.summary().timing, 25);
});
test("Review schedule follows local dates, handles long gaps and failed reviews", () => {
	const base = Date.UTC(2026, 1, 1, 12),
		day = 86400000;
	const lesson = course[0];
	const events: Entry[] = [];
	const add = (d: number, step: 1 | 2, passed = true) =>
		events.push({
			lesson: lesson.id,
			id: randomUUID(),
			version: lesson.version,
			exercise: lesson.exercises[step - 1].id,
			at: base + day * d,
			source: "midi",
			bpm: null,
			hints: false,
			step,
			hits: 1,
			errors: 0,
			passed,
		});
	const due = (d: number) =>
		reviews(events, course, base + d * day, "Asia/Ho_Chi_Minh");
	add(0, 1);
	add(0, 2);
	for (const d of [1, 4, 11, 25]) {
		assert.equal(due(d - 1).length, 0);
		assert.equal(due(d).length, 1);
		add(d, 2);
	}
	assert.equal(due(90)[0].late, 51);
	add(90, 2, false);
	assert.equal(due(90).length, 1);
});
test("Daily plan freezes completed steps, keeps a favorite and adapts unfinished work", () => {
	const db = setup();
	try {
		const now = Date.UTC(2026, 1, 1);
		const first = plan(db, "me", undefined, now);
		assert.deepEqual(
			first.items.map((i) => i.minutes),
			[5, 5, 10, 8, 2],
		);
		assert.equal(first.items[0].href, "/learn/01");
		assert.ok(first.items.every((i) => i.reason && i.href));
		const frozen = plan(
			db,
			"me",
			{ slot: 0, href: first.items[0].href, state: "done" },
			now,
		);
		storeAttempt(db, "me", attempt());
		storeAttempt(db, "me", attempt());
		const changed = plan(db, "me", { focus: "07" }, now);
		assert.deepEqual(frozen.items[0], changed.items[0]);
		assert.equal(changed.items[2].href, "/learn/07");
		assert.equal(changed.advice?.settings.bpm, 65);
		assert.equal(changed.items[3].href, "/practice/binh-minh?coach=1");
		preference(db, "me", "qua-deo", { favorite: true });
		assert.equal(plan(db, "me", undefined, now).piece, "qua-deo");
		assert.equal(
			plan(db, "me", undefined, now + 86400000).items[0].state,
			undefined,
		);
		assert.equal(plan(db, "other", undefined, now).items[0].state, undefined);
	} finally {
		db.$client.close();
	}
});
test("Voice commands reject unsupported hands, boundaries and composite actions", () => {
	const limits = { bars: 4, max: 80, hands: ["both", "P"] };
	for (const text of [
		"lặp ô 0",
		"lặp ô 3 đến ô 2",
		"lặp ô 5",
		"đặt 81 BPM",
		"39 BPM",
		"tay trái",
		"lặp ô 1 và thoát",
	])
		assert.equal(command(text, limits), null);
	assert.deepEqual(command("Lặp ô 1 đến ô 3.", limits)?.patch, {
		a: 1,
		b: 3,
		loop: true,
	});
	assert.deepEqual(command("đặt 60 BPM", limits)?.patch, { bpm: 60 });
	assert.deepEqual(command("chọn tay phải", limits)?.patch, { hand: "P" });
	assert.deepEqual(command("bật đếm nhịp", limits)?.patch, { mode: "tempo" });
});
test("Gemini opt-in, minimal payload, local quotas and provider failure", async () => {
	const db = setup();
	try {
		assert.ok(service("chat", { NODE_ENV: "test" }).error);
		assert.ok(
			service("live", {
				NODE_ENV: "test",
				GEMINI_API_KEY: "fake",
				GEMINI_LIVE_MODEL: "gemini-live-1",
			}).error,
		);
		assert.ok(!question.safeParse({ question: "hi", consent: false }).success);
		assert.ok(
			!question.safeParse({ question: "private@localhost", consent: true })
				.success,
		);
		assert.ok(
			!question.safeParse({ question: "test", consent: true, file: "music" })
				.success,
		);
		const p = plan(db, "me");
		const body = chatBody("Tập gì?", { ...p, advice: advise([attempt()], 80) });
		assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), {
			goal: p.goal,
			question: "Tập gì?",
			metrics: { accuracy: 100, timingMs: 45, releaseMs: 80, source: "midi" },
		});
		const token = liveBody("gemini-live-1", 0);
		assert.equal(token.uses, 1);
		assert.equal(Date.parse(token.expireTime), 600000);
		assert.ok(!("tools" in token.bidiGenerateContentSetup));
		assert.equal(Date.parse(token.newSessionExpireTime), 60000);
		for (let i = 0; i < 100; i++)
			assert.ok(reserve(db, "me", "live", "test", i * 2000));
		assert.ok(!reserve(db, "me", "live", "test", 720000));
		assert.ok(reserve(db, "me", "chat", "test", 1));
		assert.ok(!reserve(db, "me", "chat", "test", 20));
		const fail = await generate(
			"chat",
			"gemini-test",
			body,
			async () => new Response("private", { status: 429 }),
		);
		assert.deepEqual(fail, { status: 429 });
		const good = await generate(
			"chat",
			"gemini-test",
			body,
			async (_url, init) => {
				assert.equal(init?.body, JSON.stringify(body));
				return Response.json({
					candidates: [
						{
							content: {
								parts: [
									{ thought: true, text: "internal" },
									{ text: "Tập chậm." },
								],
							},
						},
					],
				});
			},
		);
		assert.deepEqual(good, { status: 200, answer: "Tập chậm." });
	} finally {
		db.$client.close();
	}
});

test("Expired Live session closes the connection before requesting audio input", async (t) => {
	const { connect } = await import("../src/lib/tutor/live");
	let closed = false,
		reported = "";
	class MockSocket {
		onmessage?: (e: { data: string }) => void;
		constructor() {
			queueMicrotask(() =>
				this.onmessage?.({ data: JSON.stringify({ error: { code: 401 } }) }),
			);
		}
		close() {
			closed = true;
		}
	}
	class MockAudio {
		async resume() {}
		async close() {}
		audioWorklet = { addModule: async () => {} };
	}
	const fake = {
		window: new EventTarget(),
		document: new EventTarget(),
		AudioContext: MockAudio,
		WebSocket: MockSocket,
		fetch: async () =>
			Response.json({
				model: "gemini-test",
				seconds: 1,
				token: "auth_tokens/test",
			}),
	};
	for (const [key, value] of Object.entries(fake)) {
		const prior = Object.getOwnPropertyDescriptor(globalThis, key);
		Object.defineProperty(globalThis, key, { value, configurable: true });
		t.after(() => {
			if (prior) Object.defineProperty(globalThis, key, prior);
			else Reflect.deleteProperty(globalThis, key);
		});
	}
	await connect({
		partition: "test",
		signal: new AbortController().signal,
		status: (text) => {
			reported = text;
		},
	});
	assert.equal(closed, true);
	assert.match(reported, /hết hạn/);
});

test("Live guards expired tokens, pending mic permission and repeated setup messages", async (t) => {
	const { connect } = await import("../src/lib/tutor/live");
	let requests = 0,
		stopped = 0,
		closed = 0,
		calls = 0,
		seconds = 0;
	const permission = Promise.withResolvers<MediaStream>();
	class MockSocket {
		onmessage?: (e: { data: string }) => Promise<void>;
		constructor() {
			queueMicrotask(() => {
				const msg = { data: JSON.stringify({ setupComplete: {} }) };
				void this.onmessage?.(msg);
				void this.onmessage?.(msg);
			});
		}
		close() {
			closed++;
		}
	}
	class MockAudio {
		async resume() {}
		async close() {}
		audioWorklet = { addModule: async () => {} };
	}
	const fake = {
		window: new EventTarget(),
		document: new EventTarget(),
		AudioContext: MockAudio,
		WebSocket: MockSocket,
		navigator: {
			mediaDevices: {
				getUserMedia: () => {
					requests++;
					return permission.promise;
				},
			},
		},
		fetch: async () => {
			calls++;
			return Response.json({
				model: "gemini-test",
				seconds,
				token: "auth_tokens/test",
			});
		},
	};
	for (const [key, value] of Object.entries(fake)) {
		const prior = Object.getOwnPropertyDescriptor(globalThis, key);
		Object.defineProperty(globalThis, key, { value, configurable: true });
		t.after(() => {
			if (prior) Object.defineProperty(globalThis, key, prior);
			else Reflect.deleteProperty(globalThis, key);
		});
	}
	const controller = new AbortController();
	let message = "";
	const options = {
		partition: "test",
		signal: controller.signal,
		status: (text: string) => {
			message = text;
		},
	};
	await connect({ ...options, signal: AbortSignal.abort() });
	assert.equal(calls, 0);
	await connect(options);
	assert.match(message, /hết hạn/);
	assert.equal(requests, 0);
	seconds = 60;
	await connect(options);
	assert.equal(requests, 1);
	fake.window.dispatchEvent(new Event("pagehide"));
	assert.equal(closed, 1);
	permission.resolve({
		getTracks: () => [
			{
				stop: () => {
					stopped++;
				},
			},
		],
	} as unknown as MediaStream);
	await permission.promise;
	assert.equal(stopped, 1);
	assert.equal(message, "Đã tắt mic.");
	controller.abort();
	assert.equal(closed, 1);
});
