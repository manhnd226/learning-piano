export type Pulse = {
	index: number;
	time: number;
	beat: number;
	countIn: boolean;
};
export class ClickTrack {
	private next = 0;
	private index = 0;
	private timer?: ReturnType<typeof setInterval>;
	private scheduled = new Map<OscillatorNode, Pulse>();
	private last?: Pulse;
	bpm = 80;
	meter = 4;
	/** Clicks in the count-in. One bar unless set. */
	lead?: number;
	accent = true;
	constructor(
		private audio: AudioContext,
		private onPulse: (p: Pulse) => void,
	) {}
	start(countIn: boolean, position = 0) {
		this.stop();
		this.index = countIn ? -(this.lead ?? this.meter) : position;
		this.next = this.audio.currentTime + 0.08;
		this.last = undefined;
		this.schedule();
		this.timer = setInterval(() => this.schedule(), 20);
	}
	private schedule() {
		const now = this.audio.currentTime;
		for (const [node, p] of this.scheduled) {
			if (p.time > now) continue;
			this.scheduled.delete(node);
			this.last = p;
			this.onPulse(p);
		}
		// Keep musical time anchored to the audio clock even if a JS tick is delayed.
		while (this.next < now + 0.12) {
			const beat = ((this.index % this.meter) + this.meter) % this.meter;
			if (this.next >= now) {
				const node = this.audio.createOscillator();
				const gain = this.audio.createGain();
				const strong = beat === 0 && this.accent;
				node.frequency.value = strong ? 1400 : 900;
				gain.gain.setValueAtTime(strong ? 0.19 : 0.11, this.next);
				gain.gain.exponentialRampToValueAtTime(0.0001, this.next + 0.045);
				node.connect(gain).connect(this.audio.destination);
				node.start(this.next);
				node.stop(this.next + 0.05);
				this.scheduled.set(node, {
					index: this.index,
					time: this.next,
					beat,
					countIn: this.index < 0,
				});
			}
			this.index++;
			this.next += 60 / this.bpm;
		}
	}
	tap() {
		const now = this.audio.currentTime;
		const candidates = [...this.scheduled.values()];
		if (this.last) candidates.push(this.last);
		if (!candidates.length) return;
		const nearest = candidates.reduce((a, b) =>
			Math.abs(a.time - now) < Math.abs(b.time - now) ? a : b,
		);
		const delta = now - nearest.time;
		if (Math.abs(delta) <= 30 / this.bpm)
			return { index: nearest.index, ms: Math.round(delta * 1000) };
	}
	stop() {
		clearInterval(this.timer);
		for (const node of this.scheduled.keys()) node.stop();
		this.scheduled.clear();
		return (this.last?.index ?? -1) + 1;
	}
}
