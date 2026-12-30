import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { liveSeconds } from "../lib/tutor/live-tools";
import type { Db } from "./database";
import type { Plan } from "./plan";
import { aiUsage } from "./schema";
import type { Locale } from "../lib/i18n/translate";

type Kind = "chat" | "live";
const instructions =
	"Bạn là gia sư piano. Trả lời ngắn gọn bằng tiếng Việt với một bước tập cụ thể. Không suy đoán tư thế, ngón hay cổ tay từ MIDI. Không tạo lại tác phẩm có bản quyền. Không yêu cầu thông tin cá nhân. Không chào hỏi, không giới thiệu tên hay vai trò của mình, vào thẳng nội dung. Chỉ hướng dẫn, không khẳng định đã điều khiển đàn.";
export function service(kind: Kind, env = process.env) {
	const model = kind === "chat" ? env.GEMINI_CHAT_MODEL : env.GEMINI_LIVE_MODEL;
	if (!env.GEMINI_API_KEY?.trim())
		return { error: "Chưa cấu hình khóa Gemini." } as const;
	if (env.GEMINI_FREE_CONFIRMED !== "true")
		return { error: "Chưa xác nhận dự án Free Tier và hạn mức." } as const;
	if (!model || !/^gemini-[a-z0-9.-]{1,72}$/.test(model))
		return { error: "Chưa bật mô hình này trên máy chủ." } as const;
	return { model } as const;
}
export function availability() {
	return {
		chat: service("chat").error ?? "",
		live: service("live").error ?? "",
	};
}
export const consent = z.strictObject({ consent: z.literal(true) });
export const question = consent.extend({
	question: z
		.string()
		.trim()
		.min(1)
		.max(600)
		.refine(
			(q) =>
				!/@|AIza[\w-]{12,}|(?:key|token|secret|password)\s*[:=]|[\w-]{36,}/iu.test(
					q,
				),
		),
});
export function reserve(
	db: Db,
	userId: string,
	kind: Kind,
	model: string,
	at = Date.now(),
) {
	const max = kind === "live" ? 100 : 20;
	const cooldown = kind === "live" ? 2000 : 5000;
	return db.transaction(
		(tx) => {
			const recent = tx
				.select({ at: aiUsage.at })
				.from(aiUsage)
				.where(
					and(
						eq(aiUsage.userId, userId),
						eq(aiUsage.kind, kind),
						gt(aiUsage.at, at - 86400000),
					),
				)
				.orderBy(desc(aiUsage.at))
				.limit(max)
				.all();
			if (recent.length >= max || (recent[0] && at - recent[0].at < cooldown))
				return false;
			tx.insert(aiUsage).values({ userId, kind, model, at }).run();
			return true;
		},
		{ behavior: "immediate" },
	);
}
// Lesson facts may still carry Vietnamese names, so the reply language is explicit.
export const speakEnglish =
	" The learner uses the English interface. This overrides every earlier language rule: always speak and write English. Use letter names C D E instead of Đô Rê Mi, call hands left (L) and right (R), and translate any Vietnamese text you receive. When naming a button or lesson, use only the English names returned by the tools or shown in the lesson details.";
export function chatBody(q: string, plan: Plan, locale: Locale = "vi") {
	const a = plan.advice;
	return {
		systemInstruction: {
			parts: [{ text: instructions + (locale === "en" ? speakEnglish : "") }],
		},
		contents: [
			{
				role: "user",
				parts: [
					{
						text: JSON.stringify({
							question: q,
							goal: plan.goal,
							metrics: a
								? {
										accuracy: a.accuracy,
										timingMs: a.timing,
										releaseMs: a.release,
										source: a.source,
									}
								: null,
						}),
					},
				],
			},
		],
		generationConfig: { maxOutputTokens: 800 },
	};
}
export function liveBody(
	model: string,
	now: number,
	context = "",
	tools: { name: string }[] = [],
) {
	return {
		uses: 1,
		expireTime: new Date(now + liveSeconds * 1000).toISOString(),
		newSessionExpireTime: new Date(now + 60000).toISOString(),
		bidiGenerateContentSetup: {
			model: `models/${model}`,
			generationConfig: { responseModalities: ["AUDIO"] },
			inputAudioTranscription: {},
			...(tools.length
				? {
						outputAudioTranscription: {},
						tools: [{ functionDeclarations: tools }],
					}
				: {}),
			systemInstruction: { parts: [{ text: instructions + context }] },
		},
	};
}
export async function generate(
	kind: Kind,
	model: string,
	body: unknown,
	send = fetch,
) {
	const path =
		kind === "live" ? "auth_tokens" : `models/${model}:generateContent`;
	try {
		const res = await send(
			`https://generativelanguage.googleapis.com/v1beta/${path}`,
			{
				method: "POST",
				cache: "no-store",
				redirect: "error",
				signal: AbortSignal.timeout(18000),
				headers: {
					"x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
					"Content-Type": "application/json",
				},
				body: JSON.stringify(body),
			},
		);
		if (res.status === 429) return { status: 429 };
		if (!res.ok) return { status: 503 };
		const data = await res.json();
		if (kind === "live")
			return typeof data.name === "string" &&
				data.name.startsWith("auth_tokens/")
				? { status: 200, token: data.name, model }
				: { status: 503 };
		const answer = data.candidates?.[0]?.content?.parts
			?.filter((p: { thought?: boolean }) => !p.thought)
			.map((p: { text?: string }) => p.text)
			.join("")
			.trim();
		if (
			answer &&
			!(
				process.env.GEMINI_API_KEY &&
				answer.includes(process.env.GEMINI_API_KEY)
			)
		)
			return { status: 200, answer };
	} catch {}
	return { status: 503 };
}
