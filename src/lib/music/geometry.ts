// Positions in white-key units, shared by the canvas and future falling notes.
export type Key = {
	pitch: number;
	black: boolean;
	x: number;
	width: number;
	height: number;
};
export function layout(first = 21, last = 108) {
	let whites = 0;
	const keys: Key[] = [];
	for (let pitch = first; pitch <= last; pitch++) {
		const black = [1, 3, 6, 8, 10].includes(pitch % 12);
		keys.push({
			pitch,
			black,
			x: black ? whites - 0.32 : whites,
			width: black ? 0.64 : 1,
			height: black ? 0.625 : 1,
		});
		if (!black) whites++;
	}
	return {
		whites,
		keys: keys.sort((a, b) => Number(a.black) - Number(b.black)),
	};
}
export const full = layout();
export const center = layout(48, 72);
export function hitTest(
	board: ReturnType<typeof layout>,
	x: number,
	y: number,
) {
	if (x < 0 || y < 0 || x >= 1 || y > 1) return;
	return board.keys.findLast(
		(k) =>
			k.x <= x * board.whites &&
			x * board.whites < k.x + k.width &&
			y <= k.height,
	)?.pitch;
}
export function percentile(samples: number[], q: number) {
	if (!samples.length) return 0;
	return [...samples].sort((a, b) => a - b)[Math.ceil(q * samples.length) - 1];
}
