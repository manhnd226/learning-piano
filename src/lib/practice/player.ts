import type { InputEvent } from "../midi";
import { voice } from "../music/sound";
import { Round, type Settings } from "./engine";
import { score as original, ppq } from "./score";
import type { Attempt } from "./attempt";

export class Player {
	private frame = 0;
	private voices = new Map<string, (cut: boolean) => void>();
	private counted = new Set<number>();
	private now() {
		return this.audio.currentTime * 1000;
	}
	round: Round;
	constructor(
		private audio: AudioContext,
		settings: Settings,
		private offset: number,
		private paint: (tick: number, rate: number) => void,
		private feedback: (message: string, tick: number) => void,
		private finish: (result: Attempt["result"] | null, loop: boolean) => void,
		private score = original,
	) {
		this.round = new Round(settings, score);
	}
	private silence() {
		for (const stop of this.voices.values()) stop(true);
		this.voices.clear();
	}
	pause() {
		this.round.clock.pause(this.now());
		this.round.judge.clearHeld();
		cancelAnimationFrame(this.frame);
		this.silence();
	}
	start() {
		this.round.clock.start(this.now());
		this.step();
	}
	change(settings: Settings) {
		const { clock } = this.round;
		if (clock.rate !== settings.bpm / Math.round(this.score.measures[0].bpm)) {
			clock.speed(
				this.now(),
				settings.bpm / Math.round(this.score.measures[0].bpm),
			);
			this.silence();
		}
		Object.assign(this.round.settings, settings);
		if (this.round.waiting && clock.running) this.step();
	}
	input(event: InputEvent) {
		const r = this.round;
		if (!r.clock.running || r.settings.mode === "listen") return;
		const now = this.now(),
			tick = r.tick(now),
			rate = r.clock.rate;
		const time = r.clock.time(now) - this.offset * rate;
		if (event.kind === "up") r.judge.up(event.key, time, rate);
		if (
			event.kind !== "down" ||
			(!r.waiting &&
				!r.flowing &&
				time < this.score.milliseconds(r.segment.start) - 150 * rate)
		)
			return;
		if (
			r.flowing &&
			!r.holding(now) &&
			r.judge.early(event.key, time, rate)
		) {
			this.feedback("Hơi sớm · Nhấn lại khi vạch tới nốt", tick);
			return;
		}
		const delta = r.judge.down(event.key, time, rate, r.bar(tick));
		r.advance(now);
		if (r.settings.mode !== "stage") {
			const hint =
				delta === null
					? "Chưa đúng · Thử lại"
					: r.waiting || r.flowing || Math.abs(delta) < 35
						? "Đúng nốt"
						: (delta < 0 ? "Sớm " : "Muộn ") +
							Math.round(Math.abs(delta)) +
							" ms";
			this.feedback(hint, r.tick(now));
		}
		if (r.waiting) this.step();
	}
	private step = () => {
		const r = this.round;
		if (!r.clock.running) return;
		const now = this.now(),
			tick = r.tick(now),
			rate = r.clock.rate;
		const time = r.waiting ? this.score.milliseconds(tick) : r.clock.time(now);
		const adjusted = time - this.offset * rate;
		const end = this.score.milliseconds(r.segment.end);
		const listen = r.settings.mode === "listen";
		if (
			!listen &&
			r.judge.expire(adjusted, rate) &&
			r.settings.mode === "tempo"
		)
			this.feedback("Bỏ lỡ nốt", tick);
		this.paint(tick, rate);
		if (time >= end && (listen || r.waiting || !r.judge.group.length)) {
			this.pause();
			const loop = r.settings.loop;
			this.finish(listen ? null : r.judge.summary(), loop);
			if (loop && (!r.waiting || r.segment.targets.length)) {
				this.counted.clear();
				this.round = new Round({ ...r.settings }, this.score);
				this.start();
			}
			return;
		}
		if (!r.waiting && tick < r.segment.start) {
			for (const beat of [2, 1]) {
				const delay =
					(this.score.milliseconds(r.segment.start - beat * ppq) - time) / rate;
				const id = `beat${beat}`;
				if (delay <= 0 && this.voices.has(id)) this.counted.add(beat);
				if (delay <= 100 && !this.voices.has(id) && !this.counted.has(beat)) {
					const start = (now + Math.max(0, delay)) / 1000;
					this.voices.set(
						id,
						voice(this.audio, beat === 2 ? 79 : 72, 65, start, start + 0.07),
					);
				}
			}
		}
		const horizon = this.score.position(time + (r.waiting ? 0 : 110 * rate));
		for (const n of r.segment.audio) {
			if (n.tick > horizon + 0.0001) break;
			// The accompaniment enters together with the learner's note.
			if (r.flowing && n.tick >= (r.judge.next ?? Infinity)) break;
			if (this.voices.has(n.id)) {
				// Waiting can skip forward after a chord. Cut the previous accompaniment
				// at its score boundary even when the learner plays ahead of the sample.
				if (r.waiting && (n.soundEnd ?? n.end) <= tick) {
					this.voices.get(n.id)?.(true);
					this.voices.delete(n.id);
				}
				continue;
			}
			const delay = (this.score.milliseconds(n.tick) - time) / rate;
			const duration =
				(this.score.milliseconds(Math.min(n.soundEnd ?? n.end, r.segment.end)) -
					time) /
				rate;
			if (delay > (r.waiting ? 0 : 110) || duration <= 0) continue;
			this.voices.set(
				n.id,
				voice(
					this.audio,
					n.pitch,
					n.velocity ?? 85,
					(now + Math.max(0, delay)) / 1000,
					(now + duration) / 1000,
				),
			);
		}
		if (!r.waiting) this.frame = requestAnimationFrame(this.step);
	};
}
