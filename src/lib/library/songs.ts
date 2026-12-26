import { ppq, type Hand, type Target } from "../practice/score";
import type { Measure, Music, Piece } from "./model";
// Familiar public-domain melodies and two original pieces, arranged by Aria.
// A bar is a list of tokens: pitches joined by "+", then ":" and quarter beats.
// "F#4" is a single quarter, "C3+G3:2" a half-note chord, "r:0.5" a rest.
type Form = {
	bpm: number;
	beats?: number;
	unit?: number;
	fifths?: number;
	pickup?: number;
	tempos?: Record<number, number>;
};
const kinds: Record<string, [kind: string, dot?: true]> = {
	0.25: ["16th"],
	0.5: ["eighth"],
	0.75: ["eighth", true],
	1: ["quarter"],
	1.5: ["quarter", true],
	2: ["half"],
	3: ["half", true],
	4: ["whole"],
};
function read(token: string) {
	const [names, length = "1"] = token.split(":");
	const beats = Number(length);
	const kind = kinds[beats];
	if (!kind) throw Error(token);
	const chord =
		names === "r"
			? []
			: names.split("+").map((name) => {
					const match = /^([A-G])([#b]?)([1-7])$/.exec(name);
					if (!match) throw Error(token);
					const [, step, sign, octave] = match;
					const alter = sign === "#" ? 1 : sign === "b" ? -1 : 0;
					return {
						step,
						alter,
						octave: +octave,
						pitch:
							12 * (+octave + 1) +
							[0, 2, 4, 5, 7, 9, 11]["CDEFGAB".indexOf(step)] +
							alter,
					};
				});
	return { chord, kind, ticks: beats * ppq };
}
export function arrange(right: string, left: string, form: Form): Music {
	const { beats = 4, unit = 4, fifths = 0, pickup } = form;
	const split = (text: string) =>
		text.split("|").map((bar) => bar.trim().split(/\s+/).map(read));
	const hands = { P: split(right), T: split(left) };
	if (hands.P.length !== hands.T.length) throw Error("Hai tay lệch số ô");
	const notes: Target[] = [];
	const measures: Measure[] = [];
	const tempos: Music["tempos"] = [];
	let tick = 0,
		ms = 0,
		bpm = form.bpm;
	let xml =
		'<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">';
	for (const index of hands.P.keys()) {
		const number = index + 1;
		const partial = index === 0 && pickup !== undefined;
		const length = (partial ? pickup : (beats * 4) / unit) * ppq;
		bpm = form.tempos?.[number] ?? bpm;
		xml += `<measure number="${number}"${partial ? ' implicit="yes"' : ""}>`;
		if (!index)
			xml += `<attributes><divisions>${ppq}</divisions><key><fifths>${fifths}</fifths></key><time><beats>${beats}</beats><beat-type>${unit}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>`;
		if (!index || form.tempos?.[number]) {
			xml += `<sound tempo="${bpm}"/>`;
			tempos.push({ tick, bpm });
		}
		for (const [hand, staff] of [
			["P", 1],
			["T", 2],
		] as [Hand, number][]) {
			if (staff === 2) xml += `<backup><duration>${length}</duration></backup>`;
			let at = tick;
			for (const { chord, kind, ticks } of hands[hand][index]) {
				const end = `<duration>${ticks}</duration><voice>${staff}</voice><type>${kind[0]}</type>${kind[1] ? "<dot/>" : ""}<staff>${staff}</staff></note>`;
				if (!chord.length) xml += `<note><rest/>${end}`;
				for (const [i, { step, alter, octave, pitch }] of chord.entries()) {
					const id = `${hand}-${at}-${pitch}`;
					notes.push({
						id,
						hand,
						pitch,
						spelling: { step, alter, octave },
						bar: number,
						tick: at,
						end: at + ticks,
					});
					xml += `<note id="${id}">${i ? "<chord/>" : ""}<pitch><step>${step}</step>${alter ? `<alter>${alter}</alter>` : ""}<octave>${octave}</octave></pitch>${end}`;
				}
				at += ticks;
			}
			if (at !== tick + length)
				throw Error(`Sai độ dài ô ${number}, tay ${hand}`);
		}
		xml += "</measure>";
		measures.push({
			start: tick,
			end: tick + length,
			bpm,
			pass: 1,
			ms,
			beats,
			unit,
		});
		ms += ((length / ppq) * 60000) / bpm;
		tick += length;
	}
	return {
		notes: notes.sort((a, b) => a.tick - b.tick),
		measures,
		tempos,
		pedals: [],
		xml: `${xml}</part></score-partwise>`,
	};
}
// Broken-chord bars: each group of notes is repeated to fill its bar.
function roll(bars: string[], times: number, beat = 0.5) {
	return bars
		.map((bar) =>
			Array(times)
				.fill(bar.split(" ").map((n) => `${n}:${beat}`))
				.flat()
				.join(" "),
		)
		.join(" | ");
}
const wiki = (page: string) => `https://en.wikipedia.org/wiki/${page}`;
type Info = Pick<
	Piece,
	"id" | "title" | "author" | "style" | "level" | "skill" | "mood"
> & { page?: string; credit?: string };
function song(info: Info, form: Form, right: string, left: string): Piece {
	const { page, credit, ...rest } = info;
	return {
		...rest,
		credit: credit ?? "Aria soạn bản hai tay giản lược",
		rights: page
			? "Giai điệu thuộc phạm vi công cộng · Phần đệm do Aria soạn"
			: "Sáng tác riêng của Aria",
		evidence: page ? wiki(page) : "src/lib/library/songs.ts",
		format: "Aria",
		version: 1,
		warnings: [],
		music: arrange(right, left, form),
	};
}
const nursery = { style: "Quen thuộc", mood: "Phiêu lưu" };
const carol = { style: "Giáng sinh", mood: "Phiêu lưu" };
const classic = { style: "Cổ điển" };
const kingRise = "A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5";
const kingFall = "D#5:.5 B4:.5 D#5 D5:.5 Bb4:.5 D5";
const kingEnd =
	"A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 E5:.5 A5:.5 | G5:.5 E5:.5 C5:.5 E5:.5 G5:2";
const king = `${kingRise} | ${kingFall} | ${kingEnd}`;
const kingBass = "A2 E3 A2 E3 | A2 E3 A2 E3 | A2 E3 A2 E3 | C3 G3 C3 G3";
const swan =
	"E5:2 A4:.5 B4:.5 C5:.5 D5:.5 | E5:1.5 C5:.5 E5:1.5 C5:.5 | E5:1.5 A4:.5 C5:.5 A4:.5 F4:.5 C5:.5";
const bells = "C5 B4:.5 C5:.5 A4";
const bells3 = "C5+E5 B4+D5:.5 C5+E5:.5 A4+C5";
export const songs: Piece[] = [
	song(
		{
			...nursery,
			id: "twinkle",
			title: "Twinkle, Twinkle, Little Star",
			author: "Dân ca Pháp",
			level: "Nhập môn",
			skill: "Quãng năm",
			page: "Twinkle,_Twinkle,_Little_Star",
		},
		{ bpm: 80 },
		"C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2",
		"C3:4 | F3:2 C3:2 | F3:2 C3:2 | G3:2 C3:2 | C3:2 F3:2 | C3:2 G3:2 | C3:2 F3:2 | C3:2 G3:2 | C3:4 | F3:2 C3:2 | F3:2 C3:2 | G3:2 C3:2",
	),
	song(
		{
			...nursery,
			id: "mary-lamb",
			title: "Mary Had a Little Lamb",
			author: "Dân ca Mỹ",
			level: "Nhập môn",
			skill: "Năm ngón",
			page: "Mary_Had_a_Little_Lamb",
		},
		{ bpm: 84 },
		"E4 D4 C4 D4 | E4 E4 E4:2 | D4 D4 D4:2 | E4 G4 G4:2 | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4:4",
		"C3:4 | C3:4 | G3:4 | C3:4 | C3:4 | C3:4 | G3:4 | C3:4",
	),
	song(
		{
			...nursery,
			id: "hot-cross-buns",
			title: "Hot Cross Buns",
			author: "Đồng dao Anh",
			level: "Nhập môn",
			skill: "Ba ngón đầu",
			page: "Hot_Cross_Buns_(song)",
		},
		{ bpm: 72 },
		"E4 D4 C4:2 | E4 D4 C4:2 | C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5 | E4 D4 C4:2",
		"C3:4 | C3:4 | C3:2 G3:2 | C3:4",
	),
	song(
		{
			...nursery,
			id: "london-bridge",
			title: "London Bridge Is Falling Down",
			author: "Đồng dao Anh",
			level: "Nhập môn",
			skill: "Nốt chấm dôi",
			page: "London_Bridge_Is_Falling_Down",
		},
		{ bpm: 92 },
		"G4:1.5 A4:.5 G4 F4 | E4 F4 G4:2 | D4 E4 F4:2 | E4 F4 G4:2 | G4:1.5 A4:.5 G4 F4 | E4 F4 G4:2 | D4:2 G4:2 | E4 C4:3",
		"C3:4 | C3:4 | G3:4 | C3:4 | C3:4 | C3:4 | G3:4 | C3:4",
	),
	song(
		{
			...nursery,
			id: "are-you-sleeping",
			title: "Are You Sleeping? (Frère Jacques)",
			author: "Đồng dao Pháp",
			level: "Nhập môn",
			skill: "Móc đơn đều",
			page: "Fr%C3%A8re_Jacques",
		},
		{ bpm: 84 },
		"C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4:2 | E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 | C4 G3 C4:2",
		"C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4",
	),
	song(
		{
			...nursery,
			id: "old-macdonald",
			title: "Old MacDonald Had a Farm",
			author: "Dân ca Anh–Mỹ",
			level: "Nhập môn",
			skill: "Nốt lặp",
			page: "Old_MacDonald_Had_a_Farm",
		},
		{ bpm: 96, fifths: 1 },
		"G4 G4 G4 D4 | E4 E4 D4:2 | B4 B4 A4 A4 | G4:3 D4 | G4 G4 G4 D4 | E4 E4 D4:2 | B4 B4 A4 A4 | G4:3 D4:.5 D4:.5 | G4 G4 G4 D4:.5 D4:.5 | G4 G4 G4:2 | G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 | G4:.5 G4:.5 G4:.5 G4:.5 G4 G4 | G4 G4 G4 D4 | E4 E4 D4:2 | B4 B4 A4 A4 | G4:4",
		"G3:4 | C3:2 G3:2 | G3:2 D3:2 | G3:4 | G3:4 | C3:2 G3:2 | G3:2 D3:2 | G3:4 | G3:4 | G3:4 | G3:4 | G3:4 | G3:4 | C3:2 G3:2 | G3:2 D3:2 | G3:4",
	),
	song(
		{
			...nursery,
			id: "row-your-boat",
			title: "Row, Row, Row Your Boat",
			author: "Đồng dao Anh–Mỹ",
			level: "Nhập môn",
			skill: "Nhịp 6/8",
			page: "Row,_Row,_Row_Your_Boat",
		},
		{ bpm: 84, beats: 6, unit: 8 },
		"C4:1.5 C4:1.5 | C4 D4:.5 E4:1.5 | E4 D4:.5 E4 F4:.5 | G4:3 | C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 | E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5 | G4 F4:.5 E4 D4:.5 | C4:3",
		"C3:3 | C3:3 | C3:3 | C3:3 | C3:3 | C3:3 | G3:3 | C3:3",
	),
	song(
		{
			...nursery,
			id: "saints",
			title: "When the Saints Go Marching In",
			author: "Thánh ca dân gian Mỹ",
			level: "Nhập môn",
			skill: "Vào nhịp lấy đà",
			page: "When_the_Saints_Go_Marching_In",
		},
		{ bpm: 112, pickup: 3 },
		"C4 E4 F4 | G4:4 | r C4 E4 F4 | G4:4 | r C4 E4 F4 | G4:2 E4:2 | C4:2 E4:2 | D4:4 | r E4 E4 D4 | C4:3 C4 | E4:2 G4 G4 | G4 F4:3 | r:2 E4 F4 | G4:2 E4:2 | C4:2 D4:2 | C4:4",
		"r:3 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | G3:4 | G3:4 | C3:4 | C3:4 | F3:4 | F3:4 | C3:4 | G3:4 | C3:4",
	),
	song(
		{
			...nursery,
			id: "happy-birthday",
			title: "Happy Birthday to You",
			author: "Patty và Mildred J. Hill",
			level: "Cơ bản",
			skill: "Nhịp 3/4",
			page: "Happy_Birthday_to_You",
		},
		{ bpm: 88, beats: 3, pickup: 1 },
		"G4:.75 G4:.25 | A4 G4 C5 | B4:2 G4:.75 G4:.25 | A4 G4 D5 | C5:2 G4:.75 G4:.25 | G5 E5 C5 | B4 A4 F5:.75 F5:.25 | E5 C5 D5 | C5:2 r",
		"r | C3:3 | G3:3 | G3:3 | C3:3 | C3:3 | F3:3 | C3:2 G3 | C3:3",
	),
	song(
		{
			...nursery,
			id: "oh-susanna",
			title: "Oh! Susanna",
			author: "Stephen Foster",
			level: "Cơ bản",
			skill: "Nốt chấm dôi",
			page: "Oh!_Susanna",
		},
		{ bpm: 108, pickup: 1 },
		"C4:.5 D4:.5 | E4 G4 G4:1.5 A4:.5 | G4 E4 C4:1.5 D4:.5 | E4 E4 D4 C4 | D4:3 C4:.5 D4:.5 | E4 G4 G4:1.5 A4:.5 | G4 E4 C4:1.5 D4:.5 | E4 E4 D4 D4 | C4:4 | F4:2 F4:2 | A4 A4:2 A4 | G4 G4 E4 C4 | D4:3 C4:.5 D4:.5 | E4 G4 G4:1.5 A4:.5 | G4 E4 C4:1.5 D4:.5 | E4 E4 D4 D4 | C4:4",
		"r | C3:4 | C3:4 | C3:4 | G3:4 | C3:4 | C3:4 | C3:2 G3:2 | C3:4 | F3:4 | F3:4 | C3:4 | G3:4 | C3:4 | C3:4 | C3:2 G3:2 | C3:4",
	),
	song(
		{
			...nursery,
			id: "amazing-grace",
			title: "Amazing Grace",
			author: "New Britain · Thánh ca Mỹ",
			mood: "Trầm lắng",
			level: "Cơ bản",
			skill: "Câu dài nhịp 3/4",
			page: "Amazing_Grace",
		},
		{ bpm: 72, beats: 3, pickup: 1, fifths: 1 },
		"D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:2 E4 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | D5:2 B4 | D5:1.5 B4:.5 D5:.5 B4:.5 | G4:2 D4 | E4:1.5 G4:.5 G4:.5 E4:.5 | D4:2 D4 | G4:2 B4:.5 G4:.5 | B4:2 A4 | G4:3",
		"r | G3:3 | G3:2 D3 | C3:3 | G3:3 | G3:3 | G3:2 D3 | G3:3 | G3:3 | G3:3 | C3:3 | G3:3 | E3:3 | D3:3 | G3:3",
	),
	song(
		{
			...nursery,
			id: "auld-lang-syne",
			title: "Auld Lang Syne",
			author: "Dân ca Scotland",
			mood: "Trầm lắng",
			level: "Cơ bản",
			skill: "Giọng Fa trưởng",
			page: "Auld_Lang_Syne",
		},
		{ bpm: 88, pickup: 1, fifths: -1 },
		"C4 | F4:1.5 F4:.5 F4 A4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 F4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 D5 | C5:1.5 A4:.5 A4 C5 | D5:3 D5 | C5:1.5 A4:.5 A4 F4 | G4:1.5 F4:.5 G4 A4 | F4:1.5 D4:.5 D4 C4 | F4:4",
		"r | F3:4 | C3:4 | F3:4 | Bb2:4 | F3:4 | C3:4 | Bb2:2 C3:2 | F3:4 | F3:4 | C3:4 | F3:4 | Bb2:4 | F3:4 | C3:4 | Bb2:2 C3:2 | F3:4",
	),
	song(
		{
			...nursery,
			id: "greensleeves",
			title: "Greensleeves",
			author: "Dân ca Anh, thế kỷ 16",
			mood: "Trầm lắng",
			level: "Trung cấp",
			skill: "Rải hợp âm 6/8",
			page: "Greensleeves",
		},
		{ bpm: 66, beats: 6, unit: 8, pickup: 0.5 },
		"A4:.5 | C5 D5:.5 E5:.75 F5:.25 E5:.5 | D5 B4:.5 G4:.75 A4:.25 B4:.5 | C5 A4:.5 A4:.75 G#4:.25 A4:.5 | B4 G#4:.5 E4 A4:.5 | C5 D5:.5 E5:.75 F5:.25 E5:.5 | D5 B4:.5 G4:.75 A4:.25 B4:.5 | C5:.75 B4:.25 A4:.5 G#4:.75 F#4:.25 G#4:.5 | A4:3 | G5:1.5 G5:.75 F#5:.25 E5:.5 | D5 B4:.5 G4:.75 A4:.25 B4:.5 | C5 A4:.5 A4:.75 G#4:.25 A4:.5 | B4 G#4:.5 E4:1.5 | G5:1.5 G5:.75 F#5:.25 E5:.5 | D5 B4:.5 G4:.75 A4:.25 B4:.5 | C5:.75 B4:.25 A4:.5 G#4:.75 F#4:.25 G#4:.5 | A4:3",
		`r:.5 | ${roll(["A2 E3 A3", "G2 D3 G3", "F2 C3 F3", "E2 B2 E3", "A2 E3 A3", "G2 D3 G3", "E2 B2 E3", "A2 E3 A3", "C3 G3 C4", "G2 D3 G3", "F2 C3 F3", "E2 B2 E3", "C3 G3 C4", "G2 D3 G3", "E2 B2 E3"], 2)} | A2:3`,
	),
	song(
		{
			...carol,
			id: "jingle-bells",
			title: "Jingle Bells",
			author: "James Lord Pierpont",
			credit: "Điệp khúc · Aria soạn bản hai tay giản lược",
			level: "Nhập môn",
			skill: "Nốt lặp",
			page: "Jingle_Bells",
		},
		{ bpm: 100 },
		"E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 | E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4",
		"C3:4 | C3:4 | C3:4 | C3:4 | F3:4 | C3:4 | D3:4 | G3:4 | C3:4 | C3:4 | C3:4 | C3:4 | F3:4 | C3:4 | G3:4 | C3:4",
	),
	song(
		{
			...carol,
			id: "silent-night",
			title: "Silent Night",
			author: "Franz Xaver Gruber",
			mood: "Trầm lắng",
			level: "Cơ bản",
			skill: "Nhịp 6/8 chậm",
			page: "Silent_Night",
		},
		{ bpm: 54, beats: 6, unit: 8 },
		"G4:.75 A4:.25 G4:.5 E4:1.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5 D5:.5 B4:1.5 | C5 C5:.5 G4:1.5 | A4 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | A4 A4:.5 C5:.75 B4:.25 A4:.5 | G4:.75 A4:.25 G4:.5 E4:1.5 | D5 D5:.5 F5:.75 D5:.25 B4:.5 | C5:1.5 E5:1.5 | C5:.75 G4:.25 E4:.5 G4:.75 F4:.25 D4:.5 | C4:3",
		"C3:3 | C3:3 | G3:3 | C3:3 | F3:3 | C3:3 | F3:3 | C3:3 | G3:3 | C3:3 | C3:1.5 G3:1.5 | C3:3",
	),
	song(
		{
			...carol,
			id: "merry-christmas",
			title: "We Wish You a Merry Christmas",
			author: "Dân ca Anh",
			level: "Cơ bản",
			skill: "Đổi vị trí",
			page: "We_Wish_You_a_Merry_Christmas",
		},
		{ bpm: 112, beats: 3, pickup: 1 },
		"G4 | C5 C5:.5 D5:.5 C5:.5 B4:.5 | A4 A4 A4 | D5 D5:.5 E5:.5 D5:.5 C5:.5 | B4 G4 G4 | E5 E5:.5 F5:.5 E5:.5 D5:.5 | C5 A4 G4:.5 G4:.5 | A4 D5 B4 | C5:2 G4 | C5 C5 C5 | B4:2 B4 | C5 B4 A4 | G4:2 D5 | E5 D5 C5 | G5 G4 G4:.5 G4:.5 | A4 D5 B4 | C5:3",
		"r | C3:3 | F3:3 | D3:3 | G3:3 | C3:3 | F3:3 | D3:2 G3 | C3:3 | C3:3 | G3:3 | D3:3 | G3:3 | C3:3 | C3:3 | D3:2 G3 | C3:3",
	),
	song(
		{
			...carol,
			id: "joy-to-the-world",
			title: "Joy to the World",
			author: "Lowell Mason",
			mood: "Hùng tráng",
			level: "Cơ bản",
			skill: "Gam Đô đi xuống",
			page: "Joy_to_the_World",
		},
		{ bpm: 72, beats: 2 },
		"C5 B4:.75 A4:.25 | G4:1.5 F4:.5 | E4 D4 | C4:1.5 G4:.5 | A4:1.5 A4:.5 | B4:1.5 B4:.5 | C5:2 | r:1.5 C5:.5 | C5:.5 B4:.5 A4:.5 G4:.5 | G4:.75 F4:.25 E4:.5 C5:.5 | C5:.5 B4:.5 A4:.5 G4:.5 | G4:.75 F4:.25 E4:.5 E4:.5 | E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 | G4:1.5 F4:.25 E4:.25 | D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 | F4:1.5 E4:.25 D4:.25 | C4:.5 C5 A4:.5 | G4:.75 F4:.25 E4:.5 F4:.5 | E4 D4 | C4:2",
		"C3:2 | C3:2 | C3 G3 | C3:2 | F3:2 | G3:2 | C3:2 | C3:2 | C3:2 | C3:2 | C3:2 | C3:2 | C3:2 | C3:2 | G3:2 | G3:2 | C3 F3 | C3:2 | G3:2 | C3:2",
	),
	song(
		{
			...carol,
			id: "deck-the-halls",
			title: "Deck the Halls",
			author: "Dân ca xứ Wales",
			level: "Cơ bản",
			skill: "Chạy ngón liền bậc",
			page: "Deck_the_Halls",
		},
		{ bpm: 104 },
		"G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4 B3 C4:2 | G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 | C4 B3 C4:2 | D4:1.5 E4:.5 F4 D4 | E4:1.5 F4:.5 G4 D4 | E4:.5 F#4:.5 G4 A4:.5 B4:.5 C5 | B4 A4 G4:2 | G4:1.5 F4:.5 E4 D4 | C4 D4 E4 C4 | A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 | E4 D4 C4:2",
		"C3:4 | C3:4 | G3:2 C3:2 | G3:2 C3:2 | C3:4 | C3:4 | G3:2 C3:2 | G3:2 C3:2 | G3:4 | C3:2 G3:2 | C3:4 | D3:2 G3:2 | C3:4 | C3:4 | F3:2 C3:2 | G3:2 C3:2",
	),
	song(
		{
			...carol,
			id: "carol-of-the-bells",
			title: "Carol of the Bells",
			author: "Mykola Leontovych",
			credit: "Mô típ mở đầu · Aria soạn lại phần phát triển",
			mood: "Cao trào",
			level: "Trung cấp",
			skill: "Mẫu lặp dồn dập",
			page: "Carol_of_the_Bells",
		},
		{ bpm: 138, beats: 3 },
		[...Array(12).fill(bells), ...Array(8).fill(bells3), "A4+C5+E5:3"].join(
			" | ",
		),
		"r:3 | r:3 | r:3 | r:3 | A3:3 | G3:3 | F3:3 | E3:3 | A3 E3 A3 | G3 E3 G3 | F3 C3 F3 | E3 B2 E3 | A2+A3:3 | G2+G3:3 | F2+F3:3 | E2+E3:3 | A2+A3:3 | G2+G3:3 | F2+F3:3 | E2+E3:3 | A2+A3:3",
	),
	song(
		{
			...classic,
			id: "ode-to-joy",
			title: "Ode to Joy",
			author: "Ludwig van Beethoven",
			mood: "Hùng tráng",
			level: "Nhập môn",
			skill: "Năm ngón",
			page: "Ode_to_Joy",
		},
		{ bpm: 96 },
		"E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2 | D4 D4 E4 C4 | D4 E4:.5 F4:.5 E4 C4 | D4 E4:.5 F4:.5 E4 D4 | C4 D4 G3:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2",
		"C3:4 | G3:4 | C3:4 | G3:4 | C3:4 | G3:4 | C3:4 | G3:2 C3:2 | G3:4 | G3:2 C3:2 | G3:2 C3:2 | D3:4 | C3:4 | G3:4 | C3:4 | G3:2 C3:2",
	),
	song(
		{
			...classic,
			id: "brahms-lullaby",
			title: "Brahms' Lullaby",
			author: "Johannes Brahms",
			mood: "Trầm lắng",
			level: "Cơ bản",
			skill: "Câu ru mềm",
			page: "Wiegenlied_(Brahms)",
		},
		{ bpm: 66, beats: 3, pickup: 1 },
		"E4:.5 E4:.5 | G4:1.5 E4:.5 E4 | G4 r E4:.5 G4:.5 | C5 B4:1.5 A4:.5 | A4 G4 D4:.5 E4:.5 | F4 D4 D4:.5 E4:.5 | F4 r D4:.5 F4:.5 | B4:.5 A4:.5 G4 B4 | C5 r C4:.5 C4:.5 | C5:2 A4:.5 F4:.5 | G4:2 E4:.5 C4:.5 | F4 G4 A4 | G4:2 C4:.5 C4:.5 | C5:2 A4:.5 F4:.5 | G4:2 E4:.5 C4:.5 | F4 E4 D4 | C4:3",
		"r | C3:3 | C3:3 | C3:3 | C3:3 | G2:3 | G2:3 | G2:3 | C3:3 | F3:3 | C3:3 | F3:3 | C3:3 | F3:3 | C3:3 | G2:3 | C3:3",
	),
	song(
		{
			...classic,
			id: "new-world-largo",
			title: "New World Symphony · Largo",
			author: "Antonín Dvořák",
			credit: "Chủ đề chương 2 · Aria soạn bản hai tay giản lược",
			mood: "Trầm lắng",
			level: "Cơ bản",
			skill: "Giai điệu mênh mang",
			page: "Symphony_No._9_(Dvo%C5%99%C3%A1k)",
		},
		{ bpm: 50 },
		"E4:.75 G4:.25 G4 E4:.75 D4:.25 C4 | D4:.75 E4:.25 G4:.75 E4:.25 D4:2 | E4:.75 G4:.25 G4 E4:.75 D4:.25 C4 | D4:.75 E4:.25 D4:.75 C4:.25 C4:2 | A4:.75 C5:.25 C5 B4:.5 G4:.5 A4 | A4:.5 C5:.5 B4:.5 G4:.5 A4:2 | A4:.75 C5:.25 C5 B4:.5 G4:.5 A4 | A4:.5 C5:.5 B4:.5 G4:.5 A4:2 | E4:.75 G4:.25 G4 E4:.75 D4:.25 C4 | D4:.75 E4:.25 G4:.75 E4:.25 D4:2 | E4:.75 G4:.25 G4 C5:.75 D5:.25 E5 | D5:.75 C5:.25 D5:.75 A4:.25 C5:2",
		"C3+G3:4 | C3:2 G3:2 | C3+G3:4 | G3:2 C3:2 | F3:4 | F3:4 | F3:4 | F3:4 | C3+G3:4 | C3:2 G3:2 | C3+G3:4 | G3:2 C3+G3:2",
	),
	song(
		{
			...classic,
			id: "minuet-g",
			title: "Minuet in G",
			author: "Christian Petzold",
			credit: "16 ô đầu · Lược bỏ dấu hoa mỹ",
			mood: "Phiêu lưu",
			level: "Trung cấp",
			skill: "Hai bè đối đáp",
			page: "Minuets_in_G_major_and_G_minor",
		},
		{ bpm: 100, beats: 3, fifths: 1 },
		"D5 G4:.5 A4:.5 B4:.5 C5:.5 | D5 G4 G4 | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G4 G4 | C5 D5:.5 C5:.5 B4:.5 A4:.5 | B4 C5:.5 B4:.5 A4:.5 G4:.5 | F#4 G4:.5 A4:.5 B4:.5 G4:.5 | A4:3 | D5 G4:.5 A4:.5 B4:.5 C5:.5 | D5 G4 G4 | E5 C5:.5 D5:.5 E5:.5 F#5:.5 | G5 G4 G4 | C5 D5:.5 C5:.5 B4:.5 A4:.5 | B4 C5:.5 B4:.5 A4:.5 G4:.5 | A4 B4:.5 A4:.5 G4:.5 F#4:.5 | G4:3",
		"G3+B3+D4:2 A3 | B3:3 | C4:3 | B3:3 | A3:3 | G3:3 | D4 B3 G3 | D4 D3:.5 C4:.5 B3:.5 A3:.5 | B3:2 A3 | G3 B3 G3 | C4:3 | B3 C4:.5 B3:.5 A3:.5 G3:.5 | A3:2 F#3 | G3:2 B3 | C4 D4 D3 | G3:2 G2",
	),
	song(
		{
			...classic,
			id: "canon",
			title: "Canon in D (giọng Đô)",
			author: "Johann Pachelbel",
			credit: "Trích ba biến tấu đầu · Chuyển sang Đô trưởng",
			mood: "Hùng tráng",
			level: "Trung cấp",
			skill: "Vòng hòa âm",
			page: "Pachelbel%27s_Canon",
		},
		{ bpm: 56 },
		"E5 D5 C5 B4 | A4 G4 A4 B4 | C5 B4 A4 G4 | F4 E4 F4 D4 | C5:.5 E5:.5 G5:.5 F5:.5 E5:.5 C5:.5 E5:.5 D5:.5 | C5:.5 A4:.5 C5:.5 G5:.5 F5:.5 A5:.5 G5:.5 F5:.5 | C5+E5 B4+D5 A4+C5 G4+B4 | F4+A4 E4+G4 F4+A4 G4+B4 | E4+G4+C5:4",
		`${Array(4).fill("C3 G2 A2 E2 | F2 C2 F2 G2").join(" | ")} | C2+C3:4`,
	),
	song(
		{
			...classic,
			id: "fur-elise",
			title: "Für Elise",
			author: "Ludwig van Beethoven",
			credit: "8 ô mở đầu",
			mood: "Trầm lắng",
			level: "Trung cấp",
			skill: "Chuyền hai tay",
			page: "F%C3%BCr_Elise",
		},
		{ bpm: 60, beats: 3, unit: 8, pickup: 0.5 },
		"E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.5 r:.25 C4:.25 E4:.25 A4:.25 | B4:.5 r:.25 E4:.25 G#4:.25 B4:.25 | C5:.5 r:.25 E4:.25 E5:.25 D#5:.25 | E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25 | A4:.5 r:.25 C4:.25 E4:.25 A4:.25 | B4:.5 r:.25 E4:.25 C5:.25 B4:.25 | A4:1.5",
		"r:.5 | r:1.5 | A2:.25 E3:.25 A3:.25 r:.75 | E2:.25 E3:.25 G#3:.25 r:.75 | A2:.25 E3:.25 A3:.25 r:.75 | r:1.5 | A2:.25 E3:.25 A3:.25 r:.75 | E2:.25 E3:.25 G#3:.25 r:.75 | A2:.25 E3:.25 A3:.25 r:.75",
	),
	song(
		{
			...classic,
			id: "swan-lake",
			title: "Swan Lake · Chủ đề thiên nga",
			author: "Pyotr Ilyich Tchaikovsky",
			credit: "Câu mở đầu · Aria soạn bản hai tay giản lược, giọng La thứ",
			mood: "Cao trào",
			level: "Trung cấp",
			skill: "Giai điệu trên nền rải",
			page: "Swan_Lake",
		},
		{ bpm: 76 },
		`${swan} | A4:2 r:.5 D5:.5 C5:.5 B4:.5 | ${swan} | A4:4`,
		`${roll(["A2 E3 A3 E3", "A2 E3 A3 E3", "F2 C3 F3 C3", "A2 E3 A3 E3", "A2 E3 A3 E3", "A2 E3 A3 E3", "F2 C3 F3 C3"], 2)} | A2+E3:4`,
	),
	song(
		{
			...classic,
			id: "mountain-king",
			title: "In the Hall of the Mountain King",
			author: "Edvard Grieg",
			credit: "Chủ đề chính · Aria soạn bản tăng tốc, giọng La thứ",
			mood: "Cao trào",
			level: "Nâng cao",
			skill: "Tăng tốc và phím đen",
			page: "In_the_Hall_of_the_Mountain_King",
		},
		{ bpm: 84, tempos: { 5: 100, 9: 116 } },
		`${king} | E5:.5 F#5:.5 G#5:.5 A5:.5 B5:.5 G#5:.5 B5 | C6:.5 G#5:.5 C6 B5:.5 G#5:.5 B5 | E5:.5 F#5:.5 G#5:.5 A5:.5 B5:.5 G#5:.5 B5 | C6:.5 G#5:.5 C6 B5 r | ${king} | A4+C5+E5+A5:4`,
		`${kingBass} | E3 B3 E3 B3 | E3 B3 E3 B3 | E3 B3 E3 B3 | E3 B3 E3 r | ${kingBass} | A2+E3+A3:4`,
	),
	song(
		{
			id: "dinh-nui-tinh-lang",
			title: "Đỉnh núi tĩnh lặng",
			author: "Aria Piano",
			style: "Điện ảnh",
			credit: "Bản gốc theo không khí phim phương Đông, ngũ cung chậm",
			mood: "Trầm lắng",
			level: "Trung cấp",
			skill: "Ngũ cung trên nền rải",
		},
		{ bpm: 60 },
		"A4:1.5 C5:.5 D5:2 | E5:3 D5 | C5:1.5 A4:.5 G4:2 | A4:4 | D5:1.5 E5:.5 G5:2 | E5:2 D5 C5 | A4 G4 C5:2 | D5:4 | E5:1.5 G5:.5 A5:2 | G5 E5 D5:2 | C5 D5:.5 C5:.5 G4:2 | A4:4",
		`${roll(["A2 E3 A3 E3", "C3 G3 C4 G3", "F2 C3 F3 C3", "A2 E3 A3 E3", "G2 D3 G3 D3", "C3 G3 C4 G3", "F2 C3 F3 C3", "G2 D3 G3 D3", "A2 E3 A3 E3", "E2 B2 E3 B2", "F2 C3 F3 C3"], 2)} | A2+E3:4`,
	),
	song(
		{
			id: "dau-truong-anh-sang",
			title: "Đấu trường ánh sáng",
			author: "Aria Piano",
			style: "Điện ảnh",
			credit: "Bản gốc theo không khí anthem thể thao điện tử",
			mood: "Cao trào",
			level: "Nâng cao",
			skill: "Hợp âm dày và nhịp dồn",
		},
		{ bpm: 96 },
		"A4 E5:1.5 D5:.5 C5 | B4:1.5 C5:.5 D5:2 | C5 G4 E5:1.5 D5:.5 | B4:4 | A4 E5:1.5 F5:.5 E5 | D5:1.5 C5:.5 B4:2 | C5 D5 E5 B4 | A4:4 | A4+E5:1.5 A4+E5:.5 C5+A5:2 | B4+G5:1.5 F5:.5 G4+E5:2 | A4+F5:1.5 E5:.5 D5 C5 | G#4+B4:4 | A4+E5:1.5 A4+E5:.5 C5+A5:2 | D5+B5:1.5 A5:.5 B4+G5:2 | A4+F5 G4+E5 F4+D5 G#4+B4 | A4+C5+E5+A5:4",
		"A2:2 E3:2 | G2:2 D3:2 | C3:2 G3:2 | E2:2 B2:2 | A2:2 E3:2 | G2:2 D3:2 | F2:2 E2:2 | A2:4 | A2+E3 A2+E3 A2+E3 A2+E3 | C3+G3 C3+G3 C3+G3 C3+G3 | F2+C3 F2+C3 F2+C3 F2+C3 | E2+B2 E2+B2 E2+B2 E2+B2 | A2+E3 A2+E3 A2+E3 A2+E3 | G2+D3 G2+D3 G2+D3 G2+D3 | F2+C3 F2+C3 E2+B2 E2+B2 | A2+E3+A3:4",
	),
];
