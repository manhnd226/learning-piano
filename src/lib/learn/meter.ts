import { type Hand, ppq, type Target } from "../practice/score";
import type { Exercise } from "./foundation";

export type Meter = {
	beats: number;
	unit: number;
	/** Ticks between two clicks. A dotted quarter in 6/8. */
	pulse: number;
	/** Clicks before the first note. */
	lead: number;
};
const plain = { beats: 4, unit: 4, pulse: ppq, lead: 4 };
export const meterOf = (task: Pick<Exercise, "meter">): Meter =>
	task.meter ?? plain;
export function meter(beats: number, unit = 4): Meter {
	return unit === 8
		? { beats, unit, pulse: 1.5 * ppq, lead: 4 }
		: { beats, unit, pulse: ppq, lead: beats === 3 ? 3 : 4 };
}
const barTicks = ({ beats, unit }: Meter) => (beats * 4 * ppq) / unit;
export const pulsesPerBar = (m: Meter) => barTicks(m) / m.pulse;

const kinds: Record<number, [type: string, dot?: true]> = {
	0.25: ["16th"],
	0.5: ["eighth"],
	0.75: ["eighth", true],
	1: ["quarter"],
	1.5: ["quarter", true],
	2: ["half"],
	3: ["half", true],
	4: ["whole"],
};
type Token = {
	step: string;
	alter: number;
	octave: number;
	/** Zero for a rest. */
	pitch: number;
	at: number;
	ticks: number;
	type: string;
	dot: boolean;
	triplet: boolean;
	/** Tied to the next token. */
	tied: boolean;
};
// Same notation as the library tunes: "E4:1.5" lasts a beat and a half, "r:.5"
// is a rest. ":t" is one note of an eighth-note triplet, a final "~" is a tie.
export function read(text: string, m: Meter): Token[][] {
	let at = 0;
	const bars = text.split("|").map((bar, i) => {
		const start = at;
		const tokens = bar
			.trim()
			.split(/\s+/)
			.map((raw): Token => {
				const match = /^(r|([A-G])([#b]?)([2-6]))(?::(t|[\d.]+))?(~)?$/.exec(
					raw,
				);
				if (!match) throw Error(raw);
				const [, , step = "", sign, octave = "0", length = "1", tie] = match;
				const triplet = length === "t";
				const kind = triplet ? kinds[0.5] : kinds[Number(length)];
				if (!kind) throw Error(raw);
				const alter = sign === "#" ? 1 : sign === "b" ? -1 : 0;
				const token = {
					step,
					alter,
					octave: +octave,
					pitch: step
						? 12 * (+octave + 1) +
							[0, 2, 4, 5, 7, 9, 11]["CDEFGAB".indexOf(step)] +
							alter
						: 0,
					at,
					ticks: triplet ? ppq / 3 : Number(length) * ppq,
					type: kind[0],
					dot: Boolean(kind[1]),
					triplet,
					tied: Boolean(tie),
				};
				at += token.ticks;
				return token;
			});
		if (at - start !== barTicks(m))
			throw Error(`Sai độ dài ô ${i + 1}: ${bar}`);
		return tokens;
	});
	const flat = bars.flat();
	for (const [i, t] of flat.entries())
		if (t.tied && (!t.pitch || flat[i + 1]?.pitch !== t.pitch))
			throw Error(`Dấu nối sai ở ${t.step}${t.octave}`);
	return bars;
}
/** One finger digit per attack. Tied notes keep the finger of the first. */
export function compose(
	id: string,
	text: string,
	fingers: string,
	m: Meter,
	hand: Hand = "P",
) {
	const part: Target[] = [];
	const bars = read(text, m);
	let open = false;
	for (const [i, bar] of bars.entries())
		for (const t of bar) {
			if (open) part[part.length - 1].end += t.ticks;
			else if (t.pitch)
				part.push({
					id: `${id}-${t.at}-${t.pitch}`,
					hand,
					pitch: t.pitch,
					finger: Number(fingers[part.length]),
					bar: i + 1,
					tick: t.at,
					end: t.at + t.ticks,
				});
			open = t.tied;
		}
	if (part.length !== fingers.length) throw Error(`Sai số ngón ${id}`);
	const pattern = Array.from(
		{ length: (bars.length * barTicks(m)) / m.pulse },
		(_, i) => {
			const at = i * m.pulse;
			return (
				part.find((n) => n.tick === at)?.pitch ??
				(part.some((n) => n.tick < at && n.end > at) ? -1 : 0)
			);
		},
	);
	return { part, pattern };
}

const simple: Record<number, string> = {
	0.25: "e",
	0.5: "&",
	0.75: "a",
	[1 / 3]: "la",
	[2 / 3]: "li",
};
const compound: Record<number, string> = { 0.5: "la", 0.75: "ta", 1: "li" };
/** What to say on each attack: "1 & 2 e & a", or "1 la li" in triple groups. */
export function counted(notes: Target[], index: number, m: Meter) {
	const start = index * m.pulse;
	const inside = notes.filter(
		(n) => n.tick >= start && n.tick < start + m.pulse,
	);
	const number = String((index % pulsesPerBar(m)) + 1);
	const held = notes.some((n) => n.tick < start && n.end > start);
	return [
		...(inside.some((n) => n.tick === start)
			? []
			: [{ count: number, note: undefined, held }]),
		...inside.map((note) => ({
			count:
				note.tick === start
					? number
					: ((m.unit === 8 ? compound : simple)[(note.tick - start) / ppq] ??
						"·"),
			note,
			held: false,
		})),
	];
}

function beams(bar: Token[], pulse: number) {
	const marks = new Map<Token, string>();
	const groups = new Map<number, Token[]>();
	for (const t of bar)
		if (t.pitch && t.ticks < ppq) {
			const key = Math.floor(t.at / pulse);
			groups.set(key, [...(groups.get(key) ?? []), t]);
		}
	for (const group of groups.values()) {
		// A rest or a longer note breaks the beam.
		const joined = group.every(
			(t, i) => !i || group[i - 1].at + group[i - 1].ticks === t.at,
		);
		if (group.length < 2 || !joined) continue;
		const place = (i: number, from: number, to: number) =>
			i === from ? "begin" : i === to ? "end" : "continue";
		const fast = group.map((t) => t.type === "16th");
		for (const [i, t] of group.entries()) {
			let xml = `<beam number="1">${place(i, 0, group.length - 1)}</beam>`;
			if (fast[i]) {
				let from = i;
				let to = i;
				while (fast[from - 1]) from--;
				while (fast[to + 1]) to++;
				xml += `<beam number="2">${
					from !== to
						? place(i, from, to)
						: i
							? "backward hook"
							: "forward hook"
				}</beam>`;
			}
			marks.set(t, xml);
		}
	}
	return marks;
}
export function rhythmXml(task: Exercise) {
	const m = meterOf(task);
	const bars = read(task.source ?? "", m);
	const fingers = (task.part ?? []).map((n) => n.finger);
	let attack = 0;
	let triplet = 0;
	let open = false;
	let xml = `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>Piano</part-name></score-part></part-list><part id="P">`;
	for (const [i, bar] of bars.entries()) {
		xml += `<measure number="${i + 1}">`;
		if (!i)
			xml += `<attributes><divisions>${ppq}</divisions><time><beats>${m.beats}</beats><beat-type>${m.unit}</beat-type></time><staves>1</staves><clef number="1"><sign>G</sign><line>2</line></clef></attributes>`;
		const beamed = beams(bar, m.pulse);
		for (const t of bar) {
			const finger = t.pitch && !open ? fingers[attack++] : undefined;
			const ties = [...(open ? ["stop"] : []), ...(t.tied ? ["start"] : [])];
			const tuplet = t.triplet ? triplet++ % 3 : -1;
			const marks =
				ties.map((type) => `<tied type="${type}"/>`).join("") +
				(tuplet === 0 ? '<tuplet type="start"/>' : "") +
				(tuplet === 2 ? '<tuplet type="stop"/>' : "") +
				(finger
					? `<technical><fingering>${finger}</fingering></technical>`
					: "");
			xml += `<note>${
				t.pitch
					? `<pitch><step>${t.step}</step>${t.alter ? `<alter>${t.alter}</alter>` : ""}<octave>${t.octave}</octave></pitch>`
					: "<rest/>"
			}<duration>${t.ticks}</duration>${ties
				.map((type) => `<tie type="${type}"/>`)
				.join(
					"",
				)}<voice>1</voice><type>${t.type}</type>${t.dot ? "<dot/>" : ""}${
				t.triplet
					? "<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>"
					: ""
			}<staff>1</staff>${beamed.get(t) ?? ""}${
				marks ? `<notations>${marks}</notations>` : ""
			}</note>`;
			open = t.tied;
		}
		xml += "</measure>";
	}
	return `${xml}</part></score-partwise>`;
}
