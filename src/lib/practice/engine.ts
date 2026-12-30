import { ppq, score as original, type Target } from "./score";
export const modes = {
	wait: "Chờ đúng nốt",
	flow: "Chờ nốt theo nhịp",
	listen: "Nghe mẫu",
	tempo: "Theo nhịp",
	stage: "Biểu diễn",
};
// Both modes stop for the learner and never score timing.
export const patient = (mode: keyof typeof modes) =>
	mode === "wait" || mode === "flow";
export const hands = { both: "Hai tay", P: "Tay phải", T: "Tay trái" };
export const names = { vi: "Đô – Rê – Mi", abc: "C – D – E", none: "Ẩn tên" };
export type Settings = {
	mode: keyof typeof modes;
	hand: keyof typeof hands;
	names: keyof typeof names;
	a: number;
	b: number;
	bpm: number;
	loop: boolean;
	staff: boolean;
	fall: boolean;
	fingers: boolean;
	accompany: boolean;
	scale: number;
};
export const defaults: Settings = {
	mode: "wait",
	hand: "P",
	names: "vi",
	a: 1,
	b: original.measures.length,
	bpm: 80,
	loop: false,
	staff: true,
	fall: true,
	fingers: true,
	accompany: true,
	scale: 100,
};
export function section(s: Settings, score = original) {
	const start = score.measures[s.a - 1].start,
		end = score.measures[s.b - 1].end;
	const notes = score.notes
		.filter((n) => n.tick < end && n.end > start)
		.map((n) => ({
			...n,
			tick: Math.max(start, n.tick),
			end: Math.min(end, n.end),
			bar: Math.max(n.bar, s.a),
		}));
	// Unison voices share a physical key, so expect only one attack.
	const attacks = new Map<string, Target>();
	for (const n of notes) {
		if (s.hand !== "both" && n.hand !== s.hand) continue;
		const key = `${n.tick}:${n.pitch}`;
		const prior = attacks.get(key);
		if (!prior || prior.end < n.end) attacks.set(key, n);
	}
	const targets = [...attacks.values()];
	const audio = notes.filter(
		(n) =>
			s.mode === "listen" ||
			(s.accompany && s.hand !== "both" && n.hand !== s.hand),
	);
	return { start, end, targets, audio };
}
export class Transport {
	private anchor = 0;
	private position: number;
	private limit = Infinity;
	running = false;
	constructor(
		start: number,
		public rate: number,
		score = original,
	) {
		this.position = score.milliseconds(start);
	}
	time(now: number) {
		return Math.min(
			this.limit,
			this.position + (this.running ? (now - this.anchor) * this.rate : 0),
		);
	}
	// Run up to this point, then stand still until the limit moves.
	until(now: number, limit: number) {
		this.position = this.time(now);
		this.anchor = now;
		this.limit = limit;
	}
	start(now: number) {
		this.anchor = now;
		this.running = true;
	}
	pause(now: number) {
		this.position = this.time(now);
		this.running = false;
	}
	speed(now: number, rate: number) {
		this.position = this.time(now);
		this.anchor = now;
		this.rate = rate;
	}
}
function median(values: number[]) {
	const v = values.map(Math.abs).sort((a, b) => a - b);
	return v.length
		? Math.round(
				(v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2,
			)
		: null;
}
export class Judge {
	private pending;
	private held = new Map<number, { note: Target; down: number }>();
	private errors = new Map<number, number>();
	private deviations: number[] = [];
	private lengths: number[] = [];
	// Compare the first correct attack of each written part at a shared onset.
	private onsets = new Map<number, { P?: number; T?: number }>();
	private spreads: number[] = [];
	hits = 0;
	extras = 0;
	constructor(
		readonly targets: Target[],
		readonly wait: boolean,
		private score = original,
		/** Widest accepted error in milliseconds. */
		limit = 150,
	) {
		const gaps = new Map<Target, number>(),
			prior = new Map<number, Target>();
		for (const note of targets) {
			const last = prior.get(note.pitch);
			if (last) {
				const gap =
					score.milliseconds(note.tick) - score.milliseconds(last.tick);
				gaps.set(last, Math.min(gap, gaps.get(last) ?? Infinity));
				gaps.set(note, gap);
			}
			prior.set(note.pitch, note);
		}
		this.pending = targets.map((note) => ({
			note,
			time: score.milliseconds(note.tick),
			window: (rate: number) =>
				Math.min(limit * rate, (gaps.get(note) ?? Infinity) / 2),
		}));
	}
	get next() {
		return this.pending[0]?.note.tick;
	}
	get group() {
		return this.pending
			.filter((t) => t.note.tick === this.next)
			.map((t) => t.note);
	}
	early(pitch: number, time: number, rate: number) {
		return this.pending.some(
			(t) =>
				t.note.tick === this.next &&
				t.note.pitch === pitch &&
				time < t.time - t.window(rate),
		);
	}
	private error(bar: number) {
		this.errors.set(bar, (this.errors.get(bar) ?? 0) + 1);
	}
	expire(time: number, rate: number) {
		if (this.wait) return 0;
		const before = this.pending.length;
		this.pending = this.pending.filter((t) => {
			if (time <= t.time + t.window(rate)) return true;
			this.error(t.note.bar);
			return false;
		});
		return before - this.pending.length;
	}
	down(pitch: number, time: number, rate: number, bar: number) {
		const candidate = this.pending
			.filter(
				(t) =>
					t.note.pitch === pitch &&
					(this.wait
						? t.note.tick === this.next
						: Math.abs(time - t.time) <= t.window(rate)),
			)
			.sort((a, b) => Math.abs(time - a.time) - Math.abs(time - b.time))[0];
		if (!candidate) {
			this.extras++;
			this.error(bar);
			return null;
		}
		this.pending.splice(this.pending.indexOf(candidate), 1);
		this.hits++;
		const delta = (time - candidate.time) / rate;
		if (!this.wait) {
			this.deviations.push(delta);
			const { hand, tick } = candidate.note;
			if (hand !== "?") {
				const pair = this.onsets.get(tick) ?? {};
				if (pair[hand] === undefined) {
					pair[hand] = delta;
					if (pair.P !== undefined && pair.T !== undefined)
						this.spreads.push(pair.P - pair.T);
					this.onsets.set(tick, pair);
				}
			}
			this.held.set(pitch, { note: candidate.note, down: time });
		}
		return delta;
	}
	up(pitch: number, time: number, rate: number) {
		const n = this.held.get(pitch);
		if (n) {
			const duration =
				this.score.milliseconds(n.note.end) -
				this.score.milliseconds(n.note.tick);
			this.lengths.push((time - n.down - duration) / rate);
		}
		this.held.delete(pitch);
	}
	clearHeld() {
		this.held.clear();
	}
	summary() {
		const count = this.targets.length;
		const worst =
			[...this.errors].sort(([a, x], [b, y]) => y - x || a - b)[0]?.[0] ?? null;
		return {
			hits: this.hits,
			misses: count - this.hits,
			extras: this.extras,
			accuracy: count
				? Math.round((100 * this.hits) / (count + this.extras))
				: null,
			early: this.deviations.filter((d) => d < 0).length,
			late: this.deviations.filter((d) => d > 0).length,
			timing: median(this.deviations),
			release: median(this.lengths),
			...(this.spreads.length ? { coordination: median(this.spreads) } : {}),
			worst,
		};
	}
}
export class Round {
	readonly segment;
	readonly judge;
	readonly clock;
	constructor(
		readonly settings: Settings,
		readonly score = original,
	) {
		this.segment = section(settings, score);
		this.judge = new Judge(this.segment.targets, patient(settings.mode), score);
		const lead = settings.mode === "tempo" || settings.mode === "stage" ? 2 : 0;
		this.clock = new Transport(
			this.segment.start - lead * ppq,
			settings.bpm / Math.round(score.measures[0].bpm),
			score,
		);
		this.advance(0);
	}
	get waiting() {
		return this.settings.mode === "wait";
	}
	get flowing() {
		return this.settings.mode === "flow";
	}
	private get gate() {
		const next = this.judge.next;
		return next === undefined ? Infinity : this.score.milliseconds(next);
	}
	advance(now: number) {
		if (this.flowing) this.clock.until(now, this.gate);
	}
	holding(now: number) {
		return this.flowing && this.clock.time(now) >= this.gate;
	}
	tick(now: number) {
		if (this.holding(now)) return this.judge.next ?? this.segment.end;
		return this.waiting
			? (this.judge.next ?? this.segment.end)
			: Math.min(this.segment.end, this.score.position(this.clock.time(now)));
	}
	bar(tick: number) {
		return Math.max(
			this.settings.a,
			Math.min(
				this.settings.b,
				1 + this.score.measures.indexOf(this.score.measureAt(tick)),
			),
		);
	}
}
