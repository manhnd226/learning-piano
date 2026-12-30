import type { InputEvent, PianoState } from "../midi";

// Original additive timbre, triggered only by the player. No MIDI output.
export function voice(
	ctx: AudioContext,
	key: number,
	velocity: number,
	start = ctx.currentTime,
	end = start + 7.1,
) {
	const level = ctx.createGain();
	const peak = 0.07 * (velocity / 127) ** 1.35;
	level.gain.setValueAtTime(0, start);
	level.gain.linearRampToValueAtTime(peak, start + 0.006);
	level.gain.exponentialRampToValueAtTime(peak * 0.42, start + 0.24);
	level.gain.exponentialRampToValueAtTime(0.00001, start + 7);
	level.connect(ctx.destination);
	const tone = ctx.createOscillator();
	tone.frequency.value = 440 * 2 ** ((key - 69) / 12);
	tone.setPeriodicWave(
		ctx.createPeriodicWave(
			new Float32Array(6),
			new Float32Array([0, 1, 0.38, 0.18, 0.09, 0.04]),
		),
	);
	tone.connect(level);
	tone.start(start);
	tone.stop(Math.min(end, start + 7.1));
	tone.onended = () => {
		level.disconnect();
		tone.disconnect();
	};
	return (cut = false) => {
		if (cut) {
			level.disconnect();
			tone.stop(ctx.currentTime);
			return;
		}
		if (typeof level.gain.cancelAndHoldAtTime === "function")
			level.gain.cancelAndHoldAtTime(ctx.currentTime);
		else level.gain.cancelScheduledValues(ctx.currentTime);
		level.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
		tone.stop(
			start > ctx.currentTime ? ctx.currentTime : ctx.currentTime + 0.18,
		);
	};
}
/** Soft click under an example, so its rhythm can be heard against the beat. */
export function click(ctx: AudioContext, start: number, strong: boolean) {
	const node = ctx.createOscillator();
	const gain = ctx.createGain();
	node.frequency.value = strong ? 1400 : 900;
	gain.gain.setValueAtTime(strong ? 0.07 : 0.04, start);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
	node.connect(gain).connect(ctx.destination);
	node.start(start);
	node.stop(start + 0.05);
	return () => {
		gain.disconnect();
		node.stop();
	};
}
export class Monitor {
	private active = new Map<number, () => void>();
	update(ctx: AudioContext, event: InputEvent, state: PianoState) {
		const id = event.channel * 128 + event.key;
		for (const [index, release] of this.active) {
			if (
				(index === id && event.kind === "down") ||
				!state.voices.some((v) => v.channel * 128 + v.key === index)
			) {
				release();
				this.active.delete(index);
			}
		}
		if (event.kind === "down")
			this.active.set(id, voice(ctx, event.key, event.value));
	}
	clear() {
		for (const release of this.active.values()) release();
		this.active.clear();
	}
}
