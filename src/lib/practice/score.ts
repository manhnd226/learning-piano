// The exercise is authored in quarter-note units. Repeats are written out
// in both the MusicXML and the timeline so every occurrence is addressable.
export const ppq = 480;
export const baseBpm = 80;
export type Hand = "T" | "P";
type Beat = [
	beats: number,
	pitches: number[],
	fingers?: number[],
	tie?: "start" | "stop",
];
export type Bar = {
	T: Beat[];
	P: Beat[];
	bpm?: number;
	pickup?: number;
	repeat?: number;
};
export type Target = {
	id: string;
	pitch: number;
	hand: Hand | "?";
	clef?: string;
	spelling?: { step: string; octave: number; alter: number };
	track?: string;
	voice?: string;
	velocity?: number;
	soundEnd?: number;
	displayTick?: number;
	finger?: number;
	bar: number;
	tick: number;
	end: number;
};
const steps = ["C", "", "D", "", "E", "F", "", "G", "", "A", "", "B"];
export function label(pitch: number, system: string): string {
	const index = pitch % 12;
	if (!steps[index]) return `${label(pitch - 1, system)}♯`;
	return system === "abc"
		? steps[index] + (Math.floor(pitch / 12) - 1)
		: ["Đô", "", "Rê", "", "Mi", "Fa", "", "Sol", "", "La", "", "Si"][index];
}
export function compile(bars: Bar[]) {
	const notes: Target[] = [];
	const measures: {
		start: number;
		end: number;
		bpm: number;
		pass: number;
		ms: number;
	}[] = [];
	let tick = 0,
		bpm = baseBpm,
		ms = 0;
	const ties = new Map<string, Target>();
	let xml =
		'<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">';
	function invalid(): never {
		throw Error(
			`Chưa đọc được ký hiệu hoặc độ dài ô nhịp ${measures.length + 1}`,
		);
	}
	for (const [index, bar] of bars.entries()) {
		if (!bar.P || !bar.T)
			throw Error(`Chưa phân được tay ở ô nhịp ${index + 1}`);
		const repeats = bar.repeat ?? 1;
		if (!Number.isInteger(repeats) || repeats < 1 || repeats > 8) invalid();
		for (let pass = 1; pass <= repeats; pass++) {
			const length = (bar.pickup ?? 4) * ppq;
			if (
				length <= 0 ||
				length > 4 * ppq ||
				(index !== 0 && bar.pickup !== undefined)
			)
				invalid();
			bpm = bar.bpm ?? bpm;
			if (!Number.isFinite(bpm) || bpm <= 0) invalid();
			const number = measures.length + 1;
			xml +=
				'<measure number="' +
				number +
				'"' +
				(bar.pickup ? ' implicit="yes"' : "") +
				">";
			if (number === 1)
				xml +=
					'<attributes><divisions>480</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>';
			if (number === 1 || bar.bpm) xml += `<sound tempo="${bpm}"/>`;
			for (const hand of ["P", "T"] as const) {
				const staff = hand === "P" ? 1 : 2;
				let at = tick;
				if (staff === 2)
					xml += `<backup><duration>${length}</duration></backup>`;
				for (const [beats, chord, fingers, tie] of bar[hand]) {
					const kind = new Map([
						[0.25, "16th"],
						[0.5, "eighth"],
						[1, "quarter"],
						[2, "half"],
						[4, "whole"],
					]).get(beats);
					if (
						!kind ||
						new Set(chord).size !== chord.length ||
						(tie && !chord.length)
					)
						invalid();
					const end = at + beats * ppq;
					for (const [i, pitch] of (chord.length ? chord : [null]).entries()) {
						let body = "<rest/>";
						const id = `${hand}-${at}-${pitch}`;
						if (pitch !== null) {
							if (pitch < 21 || pitch > 108 || !steps[pitch % 12]) invalid();
							const key = hand + pitch,
								prior = ties.get(key);
							if (tie === "stop") {
								if (!prior || prior.end !== at) invalid();
								prior.end = end;
								ties.delete(key);
							} else {
								if (prior) invalid();
								const target = {
									id,
									hand,
									pitch,
									finger: fingers?.[i],
									bar: number,
									tick: at,
									end,
								};
								notes.push(target);
								if (tie === "start") ties.set(key, target);
							}
							body =
								"<pitch><step>" +
								steps[pitch % 12] +
								"</step><octave>" +
								(Math.floor(pitch / 12) - 1) +
								"</octave></pitch>";
						}
						xml +=
							'<note id="' +
							id +
							'">' +
							(i ? "<chord/>" : "") +
							body +
							"<duration>" +
							beats * ppq +
							"</duration>" +
							(tie ? `<tie type="${tie}"/>` : "") +
							"<voice>" +
							staff +
							"</voice><type>" +
							kind +
							"</type><staff>" +
							staff +
							"</staff>" +
							(tie ? `<notations><tied type="${tie}"/></notations>` : "") +
							"</note>";
					}
					at = end;
				}
				if (at !== tick + length) invalid();
			}
			xml += "</measure>";
			measures.push({ start: tick, end: tick + length, bpm, pass, ms });
			ms += ((length / ppq) * 60000) / bpm;
			tick += length;
		}
	}
	if (ties.size || !measures.length) invalid();
	function measureAt(t: number) {
		return measures.findLast((m) => m.start <= t) ?? measures[0];
	}
	function milliseconds(t: number) {
		const m = measureAt(t);
		return m.ms + (((t - m.start) / ppq) * 60000) / m.bpm;
	}
	function position(time: number) {
		const m = measures.findLast((m) => m.ms <= time) ?? measures[0];
		return m.start + ((time - m.ms) * ppq * m.bpm) / 60000;
	}
	return {
		notes: notes.sort((a, b) => a.tick - b.tick),
		measures,
		milliseconds,
		position,
		measureAt,
		xml: `${xml}</part></score-partwise>`,
	};
}
export const score = compile([
	{
		P: [
			[1, [60], [1]],
			[1, [62], [2]],
			[2, [64], [3]],
		],
		T: [[4, [48], [5]]],
	},
	{
		P: [
			[1, [67], [5]],
			[1, [64], [3]],
			[1, [62], [2]],
			[1, []],
		],
		T: [
			[2, [55], [1]],
			[2, [53], [2]],
		],
	},
	{
		P: [
			[1, [60], [1]],
			[1, [62], [2]],
			[1, [64], [3]],
			[1, [67], [5]],
		],
		T: [[4, [52], [3]]],
	},
	{
		P: [
			[2, [62], [2]],
			[2, [60, 64], [1, 3]],
		],
		T: [[4, [48], [5]]],
	},
]);
