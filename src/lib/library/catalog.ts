import { compile, score, type Bar } from "../practice/score";
import type { Music, Piece } from "./model";
function data(s: typeof score): Music {
	return {
		notes: s.notes,
		xml: s.xml,
		measures: s.measures,
		tempos: s.measures.map((m) => ({ tick: m.start, bpm: m.bpm })),
		pedals: [],
	};
}
const original = {
	author: "Aria Piano",
	credit: "Bản tập piano nguyên bản",
	rights: "Sáng tác riêng cho giáo trình Aria",
	evidence: "src/lib/library/catalog.ts",
	style: "Điện ảnh",
	version: 1,
	format: "Aria" as const,
	warnings: [],
};
function scene(
	id: string,
	title: string,
	skill: string,
	bpm: number,
	phrases: number[][],
): Piece {
	const bars: Bar[] = phrases.map(([bass, ...melody]) => ({
		bpm,
		T: [[4, [bass]]],
		P: melody.map((p) => [4 / melody.length, [p]]),
	}));
	return {
		...original,
		id,
		title,
		skill,
		level: "Cơ bản",
		music: data(compile(bars)),
	};
}
// J. S. Bach, BWV 846, BGA XIV (1866), mm.1–4. Simplified articulation.
const bach: Bar[] = [
	[60, 64, 67, 72, 76],
	[60, 62, 69, 74, 77],
	[59, 62, 67, 74, 77],
	[60, 64, 67, 72, 76],
].map(([a, b, c, d, e]) => ({
	bpm: 56,
	T: [
		[0.25, [a]],
		[0.25, [b]],
		[1, []],
		[0.5, []],
		[0.25, [a]],
		[0.25, [b]],
		[1, []],
		[0.5, []],
	],
	P: [
		[0.5, []],
		...[c, d, e, c, d, e].map((p) => [0.25, [p]] as Bar["P"][number]),
		[0.5, []],
		...[c, d, e, c, d, e].map((p) => [0.25, [p]] as Bar["P"][number]),
	],
}));
export const catalog: Piece[] = [
	{
		...original,
		id: "binh-minh",
		title: "Bình minh",
		level: "Nhập môn",
		skill: "Năm ngón",
		evidence: "src/lib/practice/score.ts",
		music: data(score),
	},
	scene("qua-deo", "Qua đèo mây", "Giữ âm trầm", 72, [
		[50, 62, 65, 69, 67],
		[48, 64, 67, 72, 67],
		[53, 69, 67, 65, 60],
		[50, 62, 69, 65, 62],
	]),
	scene("hai-dang", "Hải đăng phương Bắc", "Bước nhảy", 64, [
		[48, 60, 67, 64, 71],
		[55, 67, 62, 69, 67],
		[53, 65, 72, 69, 64],
		[52, 64, 71, 67, 62],
		[50, 62, 69, 65, 60],
		[48, 60, 64, 67, 72],
	]),
	scene("tinh-tu", "Giữa những vì sao", "Đổi vị trí", 88, [
		[57, 69, 64, 72, 71],
		[53, 69, 72, 65, 67],
		[48, 64, 60, 67, 72],
		[55, 71, 67, 62, 67],
		[57, 64, 69, 71, 72],
		[53, 69, 65, 60, 65],
		[55, 62, 67, 71, 69],
		[48, 67, 64, 62, 60],
	]),
	{
		...original,
		id: "bach-846",
		title: "Prelude Đô trưởng · BWV 846",
		author: "Johann Sebastian Bach",
		credit: "Ô 1–4 · Aria giản lược độ ngân",
		rights:
			"Phạm vi công cộng · Bach-Gesellschaft XIV, Franz Kroll, Leipzig 1866, tr. 1",
		evidence:
			"https://imslp.org/wiki/Well-Tempered_Clavier%2C_Book_1%2C_BWV_846-869_%28Bach%2C_Johann_Sebastian%29",
		style: "Cổ điển",
		skill: "Hợp âm rải",
		level: "Trung cấp",
		music: data(compile(bach)),
	},
];

import { studies, notesOf, moods } from "../learn/repertoire";
function part(code: string, base: number): Bar["P"] {
	return [...code].map((d) => [
		4 / code.length,
		d === "0" ? [] : notesOf(d, base),
	]);
}
for (const [index, [id, title, skill, bpm, right, left]] of studies.entries()) {
	if (right) {
		const bass = left.split(" ");
		const bars = right
			.split(" ")
			.map((bar, i) => ({ P: part(bar, 60), T: part(bass[i], 48), bpm }));
		catalog.push({
			...original,
			id,
			title,
			skill,
			level:
				index < 8
					? "Nhập môn"
					: index < 16
						? "Cơ bản"
						: index < 28
							? "Trung cấp"
							: "Nâng cao",
			evidence: "src/lib/learn/repertoire.ts",
			music: data(compile(bars)),
		});
	}
	const piece = catalog.find((c) => c.id === id);
	if (!piece) throw Error(id);
	piece.mood = moods[index % 4];
}
