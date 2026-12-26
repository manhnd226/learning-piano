import { ppq, type Target } from "../lib/practice/score";
import type { Music } from "../lib/library/model";
import { invalid } from "./parser-types";
const values = [
	[1920, "whole"],
	[960, "half"],
	[480, "quarter"],
	[240, "eighth"],
	[120, "16th"],
	[60, "32nd"],
	[30, "64th"],
] as const;
function pitch(note: Target) {
	const n = note.pitch;
	if (note.spelling) {
		const { step, alter, octave } = note.spelling;
		return `<pitch><step>${step}</step><alter>${alter}</alter><octave>${octave}</octave></pitch>`;
	}

	const step = "CCDDEFFGGAAB"[n % 12];
	const alter = [1, 3, 6, 8, 10].includes(n % 12) ? "<alter>1</alter>" : "";
	return (
		"<pitch><step>" +
		step +
		"</step>" +
		alter +
		"<octave>" +
		(Math.floor(n / 12) - 1) +
		"</octave></pitch>"
	);
}
// Generate notation from numeric fields only. Original XML never enters the DOM.
export function engrave(music: Music, check: () => void) {
	const grid = music.grid ? (4 * ppq) / music.grid : 30;
	const voices = new Map<string, { staff: number; notes: Target[] }>();
	const staffIds = new Map<string, number>();
	const ids = [
		...new Set(
			music.notes.map((n) => (music.grid ? n.hand : (n.track ?? "?"))),
		),
	];
	ids.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
	for (const id of ids) staffIds.set(id, staffIds.size + 1);
	for (const n of music.notes) {
		const id = music.grid ? n.hand : (n.track ?? "?");

		const key = `${id}:${n.voice ?? 1}`;
		const voice = voices.get(key) ?? {
			staff: staffIds.get(id) ?? 1,
			notes: [],
		};
		voice.notes.push(n);
		voices.set(key, voice);
	}
	if (voices.size > 12 || staffIds.size > 4) return "";
	const list = [...voices.values()];
	let xml =
		'<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P"><part-name>Piano</part-name></score-part></part-list><part id="P">';
	for (const [i, bar] of music.measures.entries()) {
		const length = bar.end - bar.start;
		if (length % 30 !== 0 || length > 7680) return "";
		xml += `<measure number="${i + 1}">`;
		if (
			i === 0 ||
			bar.beats !== music.measures[i - 1].beats ||
			bar.unit !== music.measures[i - 1].unit ||
			list.some((v) => {
				const here = v.notes.find((n) => n.bar === i + 1);
				return here && here.clef !== v.notes.findLast((n) => n.bar <= i)?.clef;
			}) ||
			music.measures[i - 1].end - music.measures[i - 1].start !== length
		) {
			const beat = [480, 240, 120, 60, 30].find((b) => length % b === 0) ?? 30;
			xml +=
				"<attributes><divisions>480</divisions><time><beats>" +
				(bar.beats ?? length / beat) +
				"</beats><beat-type>" +
				(bar.unit ?? 1920 / beat) +
				"</beat-type></time><staves>" +
				staffIds.size +
				"</staves>";
			for (const staff of staffIds.values()) {
				const voice = list.find((v) => v.staff === staff);
				const n =
					voice?.notes.find((n) => n.bar === i + 1) ??
					voice?.notes.findLast((n) => n.bar <= i) ??
					voice?.notes[0];
				const low = n?.clef
					? n.clef === "F"
					: n?.hand === "T" || (n?.hand === "?" && n.pitch < 60);
				xml +=
					'<clef number="' +
					staff +
					'"><sign>' +
					(low ? "F" : "G") +
					"</sign><line>" +
					(low ? 4 : 2) +
					"</line></clef>";
			}
			xml += "</attributes>";
		}
		for (const [v, voice] of list.entries()) {
			check();
			if (v) xml += `<backup><duration>${length}</duration></backup>`;
			const notes = voice.notes
				.filter((n) => n.tick < bar.end && n.end > bar.start)
				.map((n) => {
					const begin =
						n.tick < bar.start
							? -1
							: Math.min(
									length - Math.min(length, grid),
									Math.round((n.tick - bar.start) / grid) * grid,
								);
					const end =
						n.end > bar.end
							? length + 1
							: Math.min(
									length,
									Math.max(
										begin + grid,
										Math.round((n.end - bar.start) / grid) * grid,
									),
								);
					if (begin >= 0) n.displayTick = bar.start + begin;
					return { begin, end, n };
				});
			const points = [
				...new Set([
					0,
					length,
					...notes.flatMap((n) => [
						Math.max(0, n.begin),
						Math.min(length, n.end),
					]),
				]),
			].sort((a, b) => a - b);
			for (let j = 0; j < points.length - 1; j++) {
				let at = points[j];
				const active = notes.filter((n) => n.begin <= at && n.end > at);
				if (active.length > 24) return "";
				while (at < points[j + 1]) {
					check();
					const size = values.find(([ticks]) => ticks <= points[j + 1] - at);
					if (!size) return "";
					const [duration, kind] = size;
					for (let k = 0; k < Math.max(1, active.length); k++) {
						const item = active[k];
						const finger = item?.begin === at ? item.n.finger : undefined;
						const links = item
							? [
									...(item.begin < at ? ["stop"] : []),
									...(item.end > at + duration ? ["start"] : []),
								]
							: [];
						xml +=
							"<note>" +
							(k ? "<chord/>" : "") +
							(item ? pitch(item.n) : "<rest/>") +
							"<duration>" +
							duration +
							"</duration>" +
							links.map((t) => `<tie type="${t}"/>`).join("") +
							"<voice>" +
							(v + 1) +
							"</voice><type>" +
							kind +
							"</type><staff>" +
							voice.staff +
							"</staff>";
						if (links.length || finger)
							xml +=
								"<notations>" +
								links.map((t) => `<tied type="${t}"/>`).join("") +
								(finger
									? "<technical><fingering>" +
										finger +
										"</fingering></technical>"
									: "") +
								"</notations>";
						xml += "</note>";
						if (xml.length > 3000000) invalid("Khuông nhạc quá phức tạp");
					}
					at += duration;
				}
			}
		}
		xml += "</measure>";
	}
	return `${xml}</part></score-partwise>`;
}
