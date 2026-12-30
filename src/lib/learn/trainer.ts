import type { InputEvent } from "../midi";
import { note } from "../midi";
import { Judge } from "../practice/engine";
import { ppq, baseBpm, type Target } from "../practice/score";
import type { Exercise } from "./course";
import { meterOf } from "./meter";
export type Outcome = { hits: number; errors: number; passed: boolean };
export function studyNote(pitch: number) {
	if (pitch === 70) return "Si♭4";
	if (pitch === 63) return "Mi♭4";
	return note(pitch);
}
export function targets(task: Exercise) {
	if (task.part) return task.part;
	const result: Target[] = [];
	for (const [index, pitch] of task.pattern.entries()) {
		if (pitch === -1) {
			for (const n of result) if (n.end === index * ppq) n.end += ppq;
		}
		if (pitch > 0)
			for (const key of task.chords?.[index] ?? [pitch])
				result.push({
					id: `${task.id}-${index}-${key}`,
					hand: key < 60 ? "T" : "P",
					pitch: key,
					bar: 1 + Math.floor(index / 4),
					tick: index * ppq,
					end: (index + 1) * ppq,
				});
	}
	return result;
}
export function direction(expected: number, actual: number) {
	const shift =
		actual > expected ? "thấp hơn, sang trái" : "cao hơn, sang phải";
	const octave = Math.abs(expected - actual) % 12 === 0;
	return `${octave ? "Đúng tên nốt nhưng khác quãng tám. " : `Bạn vừa chơi ${note(actual)}. `}Thử ${shift}.`;
}
export class Sequence {
	index = 0;
	errors = 0;
	holding = false;
	constructor(private task: Exercise) {}
	input(e: InputEvent): string | Outcome {
		const { pattern, blind, kind } = this.task;
		const target = pattern[this.index];
		if (kind === "pedal") {
			const actions = ["down", "press", "up", "lift"];
			const action =
				e.kind === "pedal" ? (e.value >= 64 ? "press" : "lift") : e.kind;
			if (
				action !== actions[this.index] ||
				(e.kind !== "pedal" && e.key !== 60)
			)
				return { hits: 0, errors: 1, passed: false };
			this.index++;
			return (
				[
					"",
					"Đạp pedal và giữ phím.",
					"Nhả phím, vẫn giữ pedal.",
					"Nhả pedal để kết thúc.",
				][this.index] ?? { hits: 1, errors: 0, passed: true }
			);
		}
		if (e.kind === "down") {
			if (this.holding || e.key !== target) {
				this.errors++;
				const message = this.holding
					? "Nhả phím trước khi chơi nốt kế tiếp."
					: direction(target, e.key);

				this.holding = false;
				return message;
			}
			this.holding = true;
			return "Đúng rồi. Nhả phím để tiếp tục.";
		}
		if (e.kind === "up" && this.holding && e.key === target) {
			this.holding = false;
			this.index++;
			if (this.index === pattern.length)
				return {
					hits: this.index,
					errors: this.errors,
					passed: !blind || !this.errors,
				};
			return `Đúng · ${this.index} / ${pattern.length}`;
		}
		return "";
	}
}
export class Timed {
	private judge: Judge;
	private rate: number;
	/** Release times to check. `held` notes must also last long enough. */
	private long = new Map<number, { end: number; held: boolean }>();
	private faults = 0;
	private held = new Set<number>();
	private notes: Target[];
	private pulse: number;
	/** Quarter notes per minute. Differs from the click in 6/8. */
	private quarter: number;
	private limit = 150;
	constructor(
		private task: Exercise,
		private bpm: number,
	) {
		this.notes = targets(task);
		this.pulse = meterOf(task).pulse;
		this.quarter = (bpm * this.pulse) / ppq;
		this.rate = this.quarter / baseBpm;
		if (task.meter) {
			// Fast notes need a narrower window, or an uneven group would pass.
			const onsets = [...new Set(this.notes.map((n) => n.tick))];
			const gap = Math.min(...onsets.slice(1).map((t, i) => t - onsets[i]));
			this.limit = Math.max(70, Math.min(150, 0.4 * this.ms(gap)));
		}
		this.judge = new Judge(this.notes, false, undefined, this.limit);
	}
	private ms(tick: number) {
		return ((tick / ppq) * 60000) / this.quarter;
	}
	/** A short note only needs checking when silence follows it. */
	private beforeRest(n: Target) {
		return (
			this.task.meter &&
			n.end < this.pulse * this.task.pattern.length &&
			!this.notes.some((other) => other.tick === n.end)
		);
	}
	input(event: InputEvent, ms: number) {
		const time = ms * this.rate;
		if (event.kind === "up") {
			this.held.delete(event.key);
			const expected = this.long.get(event.key);
			if (
				expected &&
				(ms - expected.end > 260 || (expected.held && expected.end - ms > 260))
			)
				this.faults++;
			this.long.delete(event.key);
			this.judge.up(event.key, time, this.rate);
		}
		if (event.kind !== "down" || ms < -150) return "";
		this.held.add(event.key);
		const delta = this.judge.down(event.key, time, this.rate, 1);
		if (delta === null) return "Chưa khớp nốt hoặc phách.";
		const n = this.notes.find(
			(n) =>
				n.pitch === event.key && Math.abs(this.ms(n.tick) - ms) <= this.limit,
		);
		if (n) {
			const held = n.end - n.tick > ppq;
			if (held || this.beforeRest(n))
				this.long.set(n.pitch, { end: this.ms(n.end), held });
		}
		return Math.abs(delta) < 40
			? "Đúng phách"
			: `${(delta < 0 ? "Sớm " : "Muộn ") + Math.round(Math.abs(delta))} ms`;
	}
	beat(index: number) {
		// A note may enter up to 150 ms before the end of a rest.
		for (const [key, { end }] of this.long) {
			if ((index * 60000) / this.bpm > end + 260) {
				this.faults++;
				this.long.delete(key);
			}
		}
		if (!this.task.meter && this.task.pattern[index] === 0 && this.held.size)
			this.faults++;
	}
	finish(): Outcome {
		const { hits, misses, extras } = this.judge.summary();
		const end = (this.task.pattern.length * 60000) / this.bpm;
		const overheld = [...this.long.values()].filter(
			(n) => n.end < end - 260,
		).length;
		const errors = misses + extras + this.faults + overheld;
		return { passed: errors === 0, hits, errors };
	}
}
