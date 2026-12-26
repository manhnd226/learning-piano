export type InputEvent = {
	source: string;
	sequence: number;
	time: number;
	channel: number;
	kind: "down" | "up" | "pedal" | "clear";
	key: number;
	value: number;
};
export function normalize(
	data: ArrayLike<number>,
	source: string,
	sequence: number,
	time: number,
): InputEvent | null {
	const [status, key, value] = [data[0], data[1], data[2]];
	if (
		data.length !== 3 ||
		![status, key, value].every(Number.isInteger) ||
		status < 128 ||
		status > 255 ||
		key < 0 ||
		key > 127 ||
		value < 0 ||
		value > 127
	)
		return null;
	const type = status & 240;
	const event = {
		source,
		sequence,
		time,
		channel: (status & 15) + 1,
		key,
		value,
	};
	if (type === 176) {
		if (key === 64) return { ...event, kind: "pedal" };
		if (key === 120 || key === 123) return { ...event, kind: "clear" };
	}
	if (key < 21 || key > 108 || (type !== 144 && type !== 128)) return null;
	return { ...event, kind: type === 144 && value > 0 ? "down" : "up" };
}

type Voice = { channel: number; key: number; held: boolean };
export const empty = {
	voices: [] as Voice[],
	pedalChannels: [] as number[],
	held: [] as number[],
	sustained: [] as number[],
	last: -1,
	velocity: 0,
	pedal: false,
	presses: 0,
	releases: 0,
	chords: 0,
	pedals: 0,
	middle: false,
};
export type PianoState = typeof empty;
export function silence(s: PianoState) {
	return {
		...s,
		held: [],
		sustained: [],
		voices: [],
		pedalChannels: [],
		pedal: false,
	};
}
export function applyEvent(s: PianoState, event: InputEvent): PianoState {
	const { channel, key, kind, value } = event;
	let { voices, pedalChannels, last, velocity, presses, releases, pedals } = s;
	const same = (v: Voice) => v.channel === channel && v.key === key;
	const pressed = pedalChannels.includes(channel);
	switch (kind) {
		case "clear":
			voices = voices.filter((v) => v.channel !== channel);
			pedalChannels = pedalChannels.filter((c) => c !== channel);
			break;
		case "pedal": {
			const down = value >= 64;
			if (pressed === down) return s;
			if (pressed) {
				pedalChannels = pedalChannels.filter((c) => c !== channel);
				voices = voices.filter((v) => v.channel !== channel || v.held);
			} else {
				pedalChannels = [...pedalChannels, channel];
				pedals++;
			}
			break;
		}
		case "down":
			voices = [
				...voices.filter((v) => !same(v)),
				{ channel, key, held: true },
			];
			last = key;
			velocity = value;
			presses++;
			break;
		case "up":
			if (!voices.some((v) => same(v) && v.held)) return s;
			voices = pressed
				? voices.map((v) => (same(v) ? { ...v, held: false } : v))
				: voices.filter((v) => !same(v));
			releases++;
			break;
	}
	const held = [...new Set(voices.filter((v) => v.held).map((v) => v.key))];
	const sustained = [
		...new Set(
			voices.filter((v) => !v.held && !held.includes(v.key)).map((v) => v.key),
		),
	];
	return {
		voices,
		pedalChannels,
		held,
		sustained,
		last,
		velocity,
		pedal: pedalChannels.length > 0,
		presses,
		releases,
		pedals,
		middle: s.middle || last === 60,
		chords: s.chords + Number(s.held.length < 3 && held.length >= 3),
	};
}
export function receive(s: PianoState, data: ArrayLike<number>) {
	const event = normalize(data, "test", 0, 0);
	return event ? applyEvent(s, event) : s;
}
export function note(n: number) {
	return n === 60
		? "Đô giữa (C4)"
		: [
				"Đô",
				"Đô♯",
				"Rê",
				"Rê♯",
				"Mi",
				"Fa",
				"Fa♯",
				"Sol",
				"Sol♯",
				"La",
				"La♯",
				"Si",
			][n % 12] +
				(Math.floor(n / 12) - 1);
}
