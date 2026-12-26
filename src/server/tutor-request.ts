import { tutorUser, json } from "./tutor";
import {
	service,
	question,
	consent,
	reserve,
	generate,
	chatBody,
	liveBody,
} from "./gemini";
import { database } from "./database";
import { plan } from "./plan";
export async function ask(request: Request, kind: "chat" | "live") {
	const user = await tutorUser(request);
	if (user instanceof Response) return user;
	const input = (kind === "chat" ? question : consent).safeParse(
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
			? chatBody(String(input.data.question), plan(db, user.id))
			: liveBody(model, now);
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
					seconds: Math.max(0, 180 - Math.ceil((Date.now() - now) / 1000)),
				}
			: { answer: result.answer },
	);
}
