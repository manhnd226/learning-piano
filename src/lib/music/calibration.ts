export type Tap = { index: number; ms: number };
export function addTap(taps: Tap[], next: Tap) {
	if (taps.some((t) => t.index === next.index)) return taps;
	return [...taps, next];
}
export function offset(taps: Tap[]) {
	if (taps.length < 8) return null;
	const values = taps.map((t) => t.ms).sort((a, b) => a - b);
	return Math.round((values[3] + values[4]) / 2);
}
export function offsetKey(device: string) {
	return `aria.offset.v1.${device}`;
}
