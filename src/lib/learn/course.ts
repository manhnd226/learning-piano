import { advanced } from "./advanced";
import { initial, type Lesson } from "./foundation";
import { ends, chapterOf } from "./repertoire";
import { rhythm, rhythmStart } from "./rhythm";
export { chapters } from "./repertoire";
export type { Exercise, Lesson } from "./foundation";
/** Lessons in teaching order. The rhythm chapter follows lesson 44. */
function order(count: number) {
	const ids = Array.from({ length: count }, (_, i) => i + 1);
	return count < rhythmStart
		? ids
		: [
				...ids.slice(0, 44),
				...ids.slice(rhythmStart - 1),
				...ids.slice(44, rhythmStart - 1),
			];
}
const revised = initial.map((l) =>
	l.id === "07"
		? {
				...l,
				version: 2,
				example:
					"Tìm cụm hai phím đen gần giữa đàn. Phím trắng sát bên trái là C4. C3 ở nhóm hai bên trái, C5 ở nhóm hai bên phải.",
			}
		: l,
);
export function validate(course: Lesson[]) {
	if (!ends.slice(1).includes(course.length))
		throw Error("Thiếu bài trong chương");
	const seen = new Set<string>(),
		ids = new Set<string>();
	const sequence = order(course.length);
	for (const [index, l] of course.entries()) {
		const n = sequence[index];
		if (
			l.id !== String(n).padStart(2, "0") ||
			l.requires.some((id) => !seen.has(id)) ||
			!Number.isInteger(l.version) ||
			l.version < 1 ||
			[l.title, l.goal, l.explain, l.example, l.mistake, l.fix, l.skill].some(
				(t) => !t.trim(),
			) ||
			l.exercises.length !== 2 ||
			l.chapter !== chapterOf(n)
		)
			throw Error(`Bài lỗi ${l.id}`);
		seen.add(l.id);
		for (const [i, e] of l.exercises.entries()) {
			if (
				!e.prompt.trim() ||
				!e.criterion.trim() ||
				ids.has(e.id) ||
				e.id !== `${l.id}-${i + 1}` ||
				(e.kind === "self"
					? e.pattern.length !== 0
					: !e.pattern.some((p) => p > 0)) ||
				(!e.part &&
					e.pattern.some(
						(p, j) =>
							!Number.isInteger(p) ||
							!(
								(p >= 48 && p <= 72) ||
								(e.kind === "pulse" &&
									(p === 0 || (p === -1 && e.pattern[j - 1] > 0)))
							),
					))
			)
				throw Error(`Bài tập lỗi ${e.id}`);
			ids.add(e.id);
		}
	}
	return course;
}
export function release(candidate: Lesson[], previous: Lesson[]) {
	try {
		return validate(candidate);
	} catch {
		return validate(previous);
	}
}
const expanded = [...revised, ...advanced()];
const numbered = [...expanded, ...rhythm()];
export const versions = [
	initial,
	revised,
	...ends.slice(2, -1).map((end) => expanded.slice(0, end)),
	order(numbered.length).map((n) => numbered[n - 1]),
];
export const course = validate(versions[versions.length - 1]);

export function lookup(id: string, version: number) {
	for (const release of versions) {
		const l = release.find((l) => l.id === id && l.version === version);
		if (l) return l;
	}
}
