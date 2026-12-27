import { targets } from "./trainer";
import { z } from "zod";
import { course, lookup, type Lesson } from "./course";
export const entry = z
	.strictObject({
		id: z.uuid(),
		lesson: z.string().regex(/^\d{2,3}$/),
		version: z.int().positive(),
		at: z.int().positive(),
		step: z.int().min(0).max(2),
		source: z.enum(["read", "self", "midi", "touch"]),
		exercise: z.string().nullable(),
		hints: z.boolean(),
		bpm: z.int().min(40).max(80).nullable(),
		hits: z.int().min(0).max(64).nullable(),
		errors: z.int().min(0).max(50000).nullable(),
		passed: z.boolean(),
	})
	.refine((e) => {
		const lesson = lookup(e.lesson, e.version);
		if (!lesson) return false;
		const unscored =
			e.hits === null &&
			e.errors === null &&
			e.bpm === null &&
			!e.hints &&
			e.passed;
		if (e.step === 0)
			return e.source === "read" && e.exercise === null && unscored;
		const task = lesson.exercises[e.step - 1];
		if (!task || task.id !== e.exercise || (task.blind && e.hints))
			return false;
		if (task.kind === "self") return e.source === "self" && unscored;
		if (
			e.source === "read" ||
			e.source === "self" ||
			e.hits === null ||
			e.errors === null ||
			(e.bpm !== null) !== (task.kind === "pulse")
		)
			return false;
		const total = targets(task).length;
		return (
			e.hits <= total &&
			e.passed ===
				(e.hits === total &&
					((task.kind === "keys" && !task.blind) || e.errors === 0))
		);
	});
export type Entry = z.infer<typeof entry>;
export function merge(...groups: Entry[][]) {
	return [...new Map(groups.flat().map((e) => [e.id, e])).values()].sort(
		(a, b) => a.at - b.at,
	);
}
export function status(lesson: Lesson, events: Entry[]) {
	const history = events.filter((e) => e.lesson === lesson.id);
	const current = history.filter((e) => e.version === lesson.version);
	const passed = [1, 2].map((step) =>
		current.some((e) => e.step === step && e.passed),
	);
	const last = current.at(-1);
	// Furthest step ever opened. Going back to review never lowers it.
	const reached = !last ? 0 : passed.every(Boolean) ? 3 : passed[0] ? 2 : 1;
	const step = last ? Math.min(last.step + Number(last.passed), reached) : 0;
	return { history, step, reached, done: passed.every(Boolean), last };
}
export function today(events: Entry[], lessons = course) {
	const states = lessons.map((l) => ({ ...status(l, events), lesson: l }));
	const done = states.filter((s) => s.done);
	const available = states.filter(
		(s) =>
			!s.done &&
			s.lesson.requires.every((id) => done.some((d) => d.lesson.id === id)),
	);
	const recent = available
		.filter((s) => s.last)
		.sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0))[0];
	const next = recent ?? available[0] ?? states.at(-1);
	if (!next) throw Error("Thiếu bài học");
	const reason = recent
		? "Bạn đang tập dở bài này. Tiếp tục từ bước đã lưu."
		: done.length === states.length
			? "Bạn đã hoàn thành giáo trình. Thử chơi lại đoạn cuối thật đều."
			: next.lesson.requires.length
				? `Bạn đã hoàn thành bài nền ${next.lesson.requires[0]}. Hãy học tiếp kỹ năng này.`
				: "Bắt đầu bằng cách kết nối đàn và thử phím đầu tiên.";
	return {
		id: next.lesson.id,
		step: next.step,
		reason,
		completed: done.length,
	};
}
