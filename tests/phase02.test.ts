import assert from "node:assert/strict";
import { test } from "node:test";
import { normalize, receive, empty, silence } from "../src/lib/midi";
import { center, full, hitTest, percentile } from "../src/lib/music/geometry";
import {
	addTap,
	offset,
	offsetKey,
	type Tap,
} from "../src/lib/music/calibration";
import { ClickTrack, type Pulse } from "../src/lib/music/clock";

test("Giữ thông tin thiết bị, kênh và thời gian, loại nốt ngoài A0–C8", () => {
	assert.deepEqual(normalize([159, 108, 65], "ARIUS", 4, 18), {
		channel: 16,
		key: 108,
		value: 65,
		kind: "down",
		sequence: 4,
		source: "ARIUS",
		time: 18,
	});
	assert.equal(normalize([144, 21, 0], "a", 1, 2)?.kind, "up");
	for (const data of [
		[144, 20, 90],
		[144, 109, 80],
		[144, 60, 128],
		[144, 20],
		[240, 23, 32],
		[176, 66, 127],
	])
		assert.equal(normalize(data, "a", 1, 0), null);
});
test("Cùng phím trên hai kênh, ngân độc lập và đánh lại khi đang đạp pedal", () => {
	let s = receive(empty, [144, 60, 110]);
	s = receive(s, [176, 64, 64]);
	s = receive(s, [145, 60, 78]);
	s = receive(s, [128, 60, 0]);
	assert.deepEqual(s.held, [60]);
	assert.deepEqual(s.sustained, []);
	s = receive(s, [145, 60, 0]);
	assert.deepEqual(s.held, []);
	assert.deepEqual(s.sustained, [60]);
	s = receive(s, [144, 60, 33]);
	assert.deepEqual(s.sustained, []);
	assert.equal(s.velocity, 33);
	assert.equal(s.presses, 3);
	s = receive(s, [144, 60, 0]);
	assert.deepEqual(s.sustained, [60]);
	s = receive(s, [176, 64, 63]);
	assert.equal(s.pedal, false);
	assert.equal(s.voices.length, 0);
});
test("Ngắt kết nối giải phóng cả phím và pedal, không xóa bộ đếm", () => {
	const s = receive(receive(empty, [144, 21, 99]), [176, 64, 127]);
	const cleared = silence(s);
	assert.deepEqual(cleared.voices, []);
	assert.deepEqual(cleared.held, []);
	assert.equal(cleared.pedal, false);
	assert.equal(cleared.presses, 1);
	assert.equal(receive(cleared, [128, 21, 0]), cleared);
});
test("Phím đen được ưu tiên trong vùng chồng lấn ở cả hai mức zoom", () => {
	assert.equal(full.whites, 52);
	assert.equal(full.keys.length, 88);
	assert.equal(hitTest(full, 0, 0.2), 21);
	assert.equal(hitTest(full, 0.999, 0.75), 108);
	assert.equal(hitTest(center, 0.5, 0.9), 60);
	assert.equal(hitTest(center, -0.1, 0.9), undefined);
	for (const board of [full, center]) {
		for (const k of board.keys) {
			const x = (k.x + k.width / 2) / board.whites;
			assert.equal(hitTest(board, x, 0.2), k.pitch);
			if (k.black) {
				// The exact seam below a black key lies between two adjacent whites.
				for (const direction of [-1, 1]) {
					const tap = x + (direction * 0.15) / board.whites;
					assert.equal(hitTest(board, tap, 0.8), k.pitch + direction);
					assert.equal(hitTest(board, tap, 0.2), k.pitch);
				}
			}
		}
	}
});
test("Hiệu chỉnh lấy trung vị 8 phách riêng, tránh đếm hai lần và tách thiết bị", () => {
	let samples: Tap[] = [];
	for (const ms of [-80, 40, 6, 11, 9, 15, 22, 0]) {
		const index = samples.length;
		samples = addTap(samples, { index, ms });
		samples = addTap(samples, { index, ms: 100 });
	}
	assert.equal(samples.length, 8);
	assert.equal(offset(samples.slice(0, 7)), null);
	assert.equal(offset(samples), 10);
	assert.notEqual(offsetKey("ARIUS"), offsetKey("touch"));
	assert.equal(percentile([5, 4, 2, 1, 20], 0.95), 20);
});
test("Đếm vào 3/4, trọng âm, thay đổi BPM và tiếp tục đúng phách", (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	const notes: { time: number; hz: number }[] = [];
	const audio = {
		currentTime: 0,
		destination: {},
		createOscillator() {
			return {
				frequency: { value: 0 },
				connect: () => ({ connect: () => {} }),
				start(time: number) {
					notes.push({ time, hz: this.frequency.value });
				},
				stop() {},
			};
		},
		createGain() {
			return {
				gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
			};
		},
	};
	const pulses: Pulse[] = [];
	const track = new ClickTrack(audio as unknown as AudioContext, (p) =>
		pulses.push(p),
	);
	track.bpm = 120;
	track.meter = 3;
	track.start(true);
	function run(ticks: number) {
		for (let i = 0; i < ticks; i++) {
			audio.currentTime += 0.02;
			t.mock.timers.tick(20);
		}
	}
	run(81);
	assert.deepEqual(
		pulses.map((p) => p.index),
		[-3, -2, -1, 0],
	);
	assert.deepEqual(
		notes.map((n) => n.hz),
		[1400, 900, 900, 1400],
	);
	assert.equal(track.tap()?.ms, 40);
	track.bpm = 60;
	track.accent = false;
	run(76);
	assert.equal(notes.at(-1)?.time, 3.08);
	const pos = track.stop();
	assert.equal(pos, 3);
	run(100);
	assert.equal(pulses.length, 6);
	track.start(false, pos);
	run(8);
	assert.equal(pulses.at(-1)?.beat, 0);
	assert.equal(notes.at(-1)?.hz, 900);
	track.stop();
});
