export const empty = {
	held: [] as number[],
	last: -1,
	velocity: 0,
	pedal: false,
	presses: 0,
	releases: 0,
	chords: 0,
	pedals: 0,
	middle: false,
};
export function receive(s: typeof empty, data: ArrayLike<number>) {
	const [type, key, value] = [data[0] & 240, data[1], data[2]];
	if (data.length < 3 || key > 127 || value > 127) return s;
	if (type === 176 && key === 64)
		return {
			...s,
			pedal: value >= 64,
			pedals: s.pedals + Number(value >= 64 && !s.pedal),
		};
	if (type === 176 && (key === 123 || key === 120))
		return { ...s, held: [], pedal: false };
	if (key < 21 || key > 108) return s;
	if (type === 128 || (type === 144 && value === 0)) {
		if (!s.held.includes(key)) return s;
		return {
			...s,
			held: s.held.filter((n) => n !== key),
			releases: s.releases + 1,
		};
	}
	if (type !== 144 || s.held.includes(key)) return s;
	return {
		...s,
		held: [...s.held, key],
		last: key,
		velocity: value,
		middle: s.middle || key === 60,
		presses: s.presses + 1,
		chords: s.chords + Number(s.held.length === 2),
	};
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
