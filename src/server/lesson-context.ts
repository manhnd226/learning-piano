import { z } from "zod";
import { activeLessons } from "./learning";
import { groups, actions, type LessonContext } from "../lib/tutor/lesson";
import { consent } from "./gemini";

export function promptFor(ctx: LessonContext) {
	const lesson = activeLessons().find((l) => l.id === ctx.lesson);
	const task = lesson?.exercises[ctx.step - 1];
	if (!lesson || !task) return null;
	const step = groups(task)[ctx.group];
	if (!step && (task.kind !== "self" || ctx.group !== 0)) return null;
	return [
		" Hướng dẫn bằng tiếng Việt, mỗi lượt một thao tác ngắn. Đây là trạng thái lúc mở phiên, không tự nhận đã quan sát phím hay ngón tay.",
		`Bài ${lesson.id} – ${lesson.title}. ${lesson.explain} Bài tập ${ctx.step}. ${task.prompt}`,
		step
			? `Bước ${ctx.group + 1}. ${step.cue}. Số lỗi thử ${ctx.errors}.`
			: task.criterion,
		`Nếu vướng, gợi ý: ${lesson.fix}`,
		task.kind === "keys" || task.kind === "pulse"
			? `Người học có thể nói một lệnh riêng rồi xác nhận trên web: ${Object.values(actions).join(", ")}.`
			: "",
	].join(" ");
}
export const liveConsent = consent.extend({
	lessonContext: z
		.strictObject({
			lesson: z.string().regex(/^\d{2,3}$/),
			step: z.int().min(1).max(2),
			group: z.int().min(0).max(63),
			errors: z.int().min(0).max(99),
		})
		.optional(),
});
