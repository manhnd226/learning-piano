import { lessonTools, liveConsent, promptFor } from "./lesson-context";
import { tutorUser, json } from "./tutor";
import {
	chatBody,
	generate,
	liveBody,
	question,
	reserve,
	service,
	speakEnglish,
} from "./gemini";
import { liveSeconds } from "../lib/tutor/live-tools";
import { assistantTools } from "../lib/tutor/assistant-tools";
import { assistantPrompt } from "./screen";
import { database } from "./database";
import { plan } from "./plan";
import { translator } from "../lib/i18n/translate";
import { locale } from "./locale";
export async function ask(request: Request, kind: "chat" | "live") {
	const user = await tutorUser(request);
	if (user instanceof Response) return user;
	const input = (kind === "chat" ? question : liveConsent).safeParse(
		await request.json().catch(() => null),
	);
	if (!input.success)
		return json(
			{
				error:
					"Xác nhận quyền và bỏ email, khóa hoặc dữ liệu riêng khỏi câu hỏi.",
			},
			400,
		);
	const language = await locale();
	const ctx =
		"lessonContext" in input.data ? input.data.lessonContext : undefined;
	const assistant = "assistant" in input.data && input.data.assistant;
	const prompt = ctx
		? promptFor(ctx, translator(language))
		: assistant
			? assistantPrompt
			: "";
	if (prompt === null)
		return json({ error: "Bài tập không có trong giáo trình đang mở." }, 400);
	const { model, error } = service(kind);
	if (!model) return json({ error }, 503);
	const db = database();
	if (!reserve(db, user.id, kind, model))
		return json(
			{
				error:
					"Đang trong thời gian chờ hoặc đã hết lượt trong 24 giờ. Bạn vẫn có thể tập tại máy.",
			},
			429,
		);
	const now = Date.now();
	const payload =
		"question" in input.data
			? chatBody(String(input.data.question), plan(db, user.id), language)
			: liveBody(
					model,
					now,
					language === "en" ? prompt + speakEnglish : prompt,
					ctx ? lessonTools(ctx) : assistant ? assistantTools : [],
				);
	const result = await generate(kind, model, payload);
	if (result.status !== 200)
		return json(
			{
				error:
					result.status === 429
						? "Gemini đã chạm hạn mức. Thử lại sau."
						: "Gemini chưa phản hồi. Kiểm tra mô hình và quyền truy cập.",
			},
			result.status,
		);
	return json(
		result.token
			? {
					token: result.token,
					model,
					seconds: Math.max(
						0,
						liveSeconds - Math.ceil((Date.now() - now) / 1000),
					),
				}
			: { answer: result.answer },
	);
}
