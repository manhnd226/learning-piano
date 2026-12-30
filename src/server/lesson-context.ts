import { z } from "zod";
import { groups, type LessonContext } from "../lib/tutor/lesson";
import { toolsFor } from "../lib/tutor/live-tools";
import { consent } from "./gemini";
import { activeLessons } from "./learning";
import type { Tr } from "../lib/i18n/translate";

const find = (ctx: LessonContext) => {
	const lesson = activeLessons().find((l) => l.id === ctx.lesson);
	return { lesson, task: lesson?.exercises[ctx.step - 1] };
};
export function lessonTools(ctx: LessonContext) {
	const { task } = find(ctx);
	return task ? toolsFor(task.kind) : [];
}
export function promptFor(ctx: LessonContext, tr: Tr = (text) => text) {
	const { lesson, task } = find(ctx);
	if (!lesson || !task) return null;
	const step = groups(task)[ctx.group];
	if (!step && (task.kind !== "self" || ctx.group !== 0)) return null;
	return [
		" Hướng dẫn bằng tiếng Việt, mỗi lượt một thao tác ngắn. Không tự nhận đã nhìn thấy ngón tay.",
		`Bài ${lesson.id} – ${tr(lesson.title)}. ${tr(lesson.explain)} Bài tập ${ctx.step}. ${tr(task.prompt)}`,
		step
			? `Bước ${ctx.group + 1}. ${tr(step.cue)}. Số lỗi thử ${ctx.errors}.`
			: tr(task.criterion),
		`Nếu vướng, gợi ý: ${tr(lesson.fix)}`,
		task.kind === "self"
			? ""
			: [
					"Bạn chủ động dẫn buổi tập. Nói trước, đi từng bước, mỗi lần tối đa hai câu ngắn rồi chờ người học làm.",
					"Trước khi bảo người học nhấn phím hoặc nút, gọi point_at để làm nổi đúng chỗ đó và gọi tên của nó.",
					task.kind === "pedal"
						? ""
						: "Khi mở đầu hoặc khi người học vấp, có thể gọi play_sample. Nói xong rồi mới gọi, và im lặng khi mẫu đang phát.",
					"Khi vấp nhiều lần, dùng propose và bảo người học nhấn nút xác nhận.",
					"Tin nhắn bắt đầu bằng [Trạng thái] do ứng dụng gửi và là căn cứ duy nhất để biết đúng sai. Không đọc nguyên văn. Không tự chấm điểm hay tuyên bố đỗ.",
					"Nếu đúng, khen rất ngắn rồi dẫn bước kế tiếp. Nếu sai, chỉ cách sửa theo trạng thái. Khi xong lượt thử, chỉ vào return.",
					"Nếu công cụ trả ok=false, làm theo lời nhắn và không nói là đã làm.",
				].join(" "),
	].join(" ");
}
export const liveConsent = consent.extend({
	assistant: z.literal(true).optional(),
	lessonContext: z
		.strictObject({
			lesson: z.string().regex(/^\d{2,3}$/),
			step: z.int().min(1).max(2),
			group: z.int().min(0).max(63),
			errors: z.int().min(0).max(99),
		})
		.optional(),
});
