import type { Exercise } from "./course";
import { rhythmXml } from "./meter";
import { targets } from "./trainer";
import { ppq } from "../practice/score";
import { engrave } from "../../server/engrave";
export function exerciseXml(task: Exercise) {
	if (task.source) return rhythmXml(task);
	const notes = targets(task).map((n) => ({
		...n,
		spelling:
			n.pitch === 70 || n.pitch === 63
				? { step: n.pitch === 70 ? "B" : "E", alter: -1, octave: 4 }
				: undefined,
		track: n.hand === "P" ? "1.1" : "1.2",
		clef: n.hand === "P" ? "G" : "F",
	}));
	const measures = Array.from(
		{ length: Math.ceil(task.pattern.length / 4) },
		(_, i) => ({
			start: i * 4 * ppq,
			end: Math.min((i + 1) * 4, task.pattern.length) * ppq,
			bpm: 60,
			pass: 1,
			ms: i * 4000,
		}),
	);
	return engrave(
		{ notes, measures, tempos: [], xml: "", pedals: [] },
		() => {},
	);
}
