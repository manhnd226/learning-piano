import { createHash } from "node:crypto";
import { z } from "zod";
import { midi } from "./midi-reader";
import { musicxml } from "./xml-reader";
import { engrave } from "./engrave";
import { invalid } from "./parser-types";
import {
	timeline,
	seconds,
	type Music,
	type Preview,
} from "../lib/library/model";
export const options = z.strictObject({
	title: z.string().trim().min(1).max(120).optional(),
	mapping: z
		.record(z.string().regex(/^\d+\.\d+$/), z.enum(["T", "P", "?", "off"]))
		.optional(),
	grid: z.union([z.literal(8), z.literal(16), z.literal(32)]).default(16),
	level: z
		.enum(["Nhập môn", "Cơ bản", "Trung cấp", "Nâng cao"])
		.default("Cơ bản"),
	style: z.string().trim().min(1).max(50).default("Cá nhân"),
	skill: z.string().trim().min(1).max(80).default("Đọc nốt"),
	rights: z.boolean().default(false),
});
export const maxSize = 2 * 1024 * 1024;
export function parseMusic(
	file: Buffer,
	name: string,
	raw: unknown = {},
): Preview {
	const settings = options.safeParse(raw);
	if (!settings.success) invalid("Kiểm tra tên bài và lựa chọn bản phối");
	if (!file.length || file.length > maxSize)
		invalid("Cần tệp từ 1 byte đến 2 MB");
	if (!name || name.length > 200 || /[\\/\0]/.test(name))
		invalid("Tên tệp không hợp lệ");
	const isMidi = /\.midi?$/i.test(name);
	if (!isMidi && !/\.(musicxml|xml)$/i.test(name))
		invalid("Chỉ nhận .mid, .midi, .xml hoặc .musicxml không nén");
	const start = performance.now();
	let events = 0;
	function check() {
		if (++events > 90000 || performance.now() - start > 1800)
			invalid("Quá nhiều sự kiện hoặc xử lý quá lâu");
	}
	const parsed = isMidi ? midi(file, check) : musicxml(file, check);
	const { tracks, measures, format, warnings } = parsed;
	if (
		tracks.length > 64 ||
		!measures.length ||
		parsed.notes.length > 4096 ||
		parsed.tempos.length > 1024
	)
		invalid("Bản nhạc trống hoặc vượt giới hạn track, nốt hay tempo");
	for (const t of tracks)
		t.choice = t.drum ? "off" : (settings.data.mapping?.[t.key] ?? t.choice);
	const selected = new Map(
		tracks.filter((t) => t.choice !== "off").map((t) => [t.key, t.choice]),
	);
	const notes = parsed.notes
		.filter((n) => selected.has(n.track ?? ""))
		.sort((a, b) => a.tick - b.tick);
	if (!notes.length)
		invalid(
			"Không có nốt piano. Hãy chọn ít nhất một track có nốt trong A0–C8",
		);
	const pedals = parsed.pedals
		.filter((p) => selected.has(p.track))
		.sort((a, b) => a.tick - b.tick);
	if (pedals.length > 4096) invalid("Quá nhiều tín hiệu pedal");
	const change = new Map<number, number>();
	for (const t of parsed.tempos) {
		if (!Number.isFinite(t.bpm) || t.bpm < 20 || t.bpm > 320)
			invalid("Chỉ hỗ trợ tempo 20–320 BPM");
		change.set(t.tick, t.bpm);
	}
	const tempos = Array.from(change, ([tick, bpm]) => ({ tick, bpm })).sort(
		(a, b) => a.tick - b.tick,
	);
	const music: Music = {
		notes,
		measures,
		tempos,
		pedals,
		xml: "",
		grid: isMidi ? settings.data.grid : undefined,
	};
	const clock = timeline(music);
	for (const bar of measures) {
		bar.ms = clock.milliseconds(bar.start);
		bar.bpm = tempos.findLast((t) => t.tick <= bar.start)?.bpm ?? 80;
	}
	for (const [index, n] of notes.entries()) {
		if (
			index >= 96 &&
			clock.milliseconds(n.tick) - clock.milliseconds(notes[index - 96].tick) <
				1000
		)
			invalid("Quá nhiều nốt trong một giây. Hãy tách riêng phần piano");
		const hand = selected.get(n.track ?? "");
		n.hand = hand === "P" || hand === "T" ? hand : "?";
		const pressed = pedals.findLast(
			(p) => p.track === n.track && p.tick <= n.end,
		);
		if (pressed?.down)
			n.soundEnd =
				pedals.find((p) => p.track === n.track && p.tick > n.end && !p.down)
					?.tick ?? measures.at(-1)?.end;
		check();
	}
	if (notes.some((n) => n.hand === "?"))
		warnings.push(
			"Chưa phân tay. Bạn có thể tập cả hai tay hoặc gán tay theo track.",
		);
	music.xml = engrave(music, check);
	if (!music.xml)
		warnings.push(
			"Không dựng được khuông ở độ chia này. Vẫn có thể luyện bằng nốt rơi.",
		);
	if (isMidi)
		warnings.push(
			"Khuông MIDI ước lượng. Âm mẫu và chấm điểm dùng thời gian gốc.",
		);
	const duration = seconds(music);
	if (duration > 1800) invalid("Bài dài hơn 30 phút");
	return {
		music,
		tracks,
		format,
		warnings,
		duration,
		title:
			settings.data.title ??
			(
				parsed.title?.trim() ||
				name.replace(/\.[^.]+$/, "") ||
				"Bản nhạc"
			).slice(0, 120),
		id: createHash("sha256").update(file).digest("hex"),
	};
}
