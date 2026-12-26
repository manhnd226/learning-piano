import type { Exercise } from "../learn/course";
import type { Trial } from "./lesson";

export const liveSeconds = 600;
export const targets = {
	keys: "Phím cần nhấn",
	sample: "Nghe mẫu",
	slow: "Nghe chậm",
	split: "Chia nhỏ",
	again: "Tập lại",
	return: "Về bài học",
};
export type Target = keyof typeof targets;
export type Proposal = "split" | "again";
export type ToolCall =
	| { name: "point_at"; target: Target }
	| { name: "play_sample"; bpm: 40 | 60 }
	| { name: "propose"; action: Proposal };
export type ToolResult = { ok: boolean; message: string };

// Declared on the server and locked into the one-use token.
export function toolsFor(kind: Exercise["kind"]) {
	if (kind === "self") return [];
	const pedal = kind === "pedal";
	const declare = (
		name: string,
		description: string,
		field: string,
		values: string[],
	) => ({
		name,
		description,
		behavior: "BLOCKING",
		parameters: {
			type: "OBJECT",
			properties: { [field]: { type: "STRING", enum: values } },
			required: [field],
		},
	});
	const point = declare(
		"point_at",
		"Làm nổi một điều khiển hoặc phím cần nhấn trên màn hình. Gọi trước khi bảo người học nhấn vào đó.",
		"target",
		pedal ? ["keys", "again", "return"] : Object.keys(targets),
	);
	const propose = declare(
		"propose",
		"Hiện nút để người học tự đồng ý chia nhỏ đoạn quanh chỗ vấp hoặc tập lại. Chưa thực hiện cho tới khi người học nhấn.",
		"action",
		pedal ? ["again"] : ["split", "again"],
	);
	if (pedal) return [point, propose];
	return [
		point,
		declare(
			"play_sample",
			"Phát âm mẫu và hiện phím theo mẫu. Kết quả chỉ trả về khi mẫu đã dừng.",
			"speed",
			["slow", "normal"],
		),
		propose,
	];
}
export function parseCall(name: unknown, args: unknown): ToolCall | null {
	const value = (args ?? {}) as Record<string, unknown>;
	if (
		name === "point_at" &&
		typeof value.target === "string" &&
		Object.hasOwn(targets, value.target)
	)
		return { name, target: value.target as Target };
	if (
		name === "play_sample" &&
		(value.speed === "slow" || value.speed === "normal")
	)
		return { name, bpm: value.speed === "slow" ? 40 : 60 };
	if (
		name === "propose" &&
		(value.action === "split" || value.action === "again")
	)
		return { name, action: value.action };
	return null;
}
// The app judges the keys. Gemini only receives this summary, never raw MIDI.
export function describe(trial: Trial, note = "") {
	return [
		"[Trạng thái]",
		note,
		trial.done
			? "Đã xong lượt thử."
			: `Bước ${trial.index + 1}/${trial.steps.length}: ${trial.steps[trial.index].cue}.`,
		`Số lỗi: ${trial.errors}.`,
		trial.feedback && `Ứng dụng vừa báo: ${trial.feedback}`,
	]
		.filter(Boolean)
		.join(" ");
}
