import type { Settings } from "../practice/engine";
export type Limits = { bars: number; max: number; hands: string[] };
export function command(
	input: string,
	limit: Limits,
): { label: string; patch: Partial<Settings> } | null {
	const line = input
		.trim()
		.toLowerCase()
		.replace(/[.!?]+$/, "")
		.replace(/\s+/g, " ");
	const speed =
		/^(?:(?:đổi|đặt|chỉnh) (?:tốc độ |bpm )?(?:thành |lên |xuống )?)?(\d{1,3}) bpm$/.exec(
			line,
		) ??
		/^(?:set|change) (?:the )?(?:speed|tempo|bpm)(?: to)? (\d{1,3})(?: bpm)?$/.exec(
			line,
		) ??
		/^set (\d{1,3}) bpm$/.exec(line);
	if (speed) {
		const bpm = Number(speed[1]);
		return bpm >= Math.ceil(limit.max / 2) && bpm <= limit.max
			? { label: `Đặt ${bpm} BPM`, patch: { bpm } }
			: null;
	}
	const loop =
		/^lặp (?:lại )?(?:từ )?ô (?:nhịp )?(\d{1,3})(?: (?:đến|tới) (?:ô )?(\d{1,3}))?$/.exec(
			line,
		) ??
		/^loop (?:bars? |measures? )(\d{1,3})(?: ?(?:to|-|–) ?(?:bar |measure )?(\d{1,3}))?$/.exec(
			line,
		);
	if (loop) {
		const a = Number(loop[1]),
			b = Number(loop[2] ?? loop[1]);
		return a >= 1 && a <= b && b <= limit.bars
			? { label: `Lặp ô ${a}–${b}`, patch: { a, b, loop: true } }
			: null;
	}
	const spoken = /^(?:choose |select |practi[cs]e |play )?(?:the )?(right|left|both) hands?$/.exec(
		line,
	);
	const side = spoken
		? ["", { right: "tay phải", left: "tay trái", both: "hai tay" }[spoken[1]]]
		: /^(?:chọn |tập )?(tay phải|tay trái|hai tay)$/.exec(line);
	if (side) {
		const hand =
			side[1] === "tay phải" ? "P" : side[1] === "tay trái" ? "T" : "both";
		if (limit.hands.includes(hand))
			return { label: `Tập ${side[1]}`, patch: { hand } };
	}
	if (line === "bật đếm nhịp" || line === "turn on count-in")
		return {
			label: "Theo nhịp · đếm trước hai phách",
			patch: { mode: "tempo" },
		};
	return null;
}
