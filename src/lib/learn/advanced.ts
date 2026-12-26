import { workshops } from "./units";
import { assignment, chapterOf, ends, lessonId } from "./repertoire";
import { catalog } from "../library/catalog";
import type { Exercise, Lesson } from "./course";
import { studyNote } from "./trainer";
import { ppq, type Target } from "../practice/score";

function decode(text: string) {
	const raw = text.replaceAll(" ", "");
	const parts = raw.match(/\[[^\]]+\]|[A-Ha-g][#b]?|[-0]/g) ?? [];
	if (parts.join("") !== raw) throw Error(text);
	return parts.map((token) => {
		if (token === "0" || token === "-") return [token === "0" ? 0 : -1];
		const letters = token.replace(/[[\]]/g, "");
		const pitches = letters.match(/[A-Ha-g][#b]?/g) ?? [];
		if (!pitches.length || pitches.join("") !== letters) throw Error(token);
		return pitches.map(([key, sign]) => {
			const base = key === key.toUpperCase() ? 60 : 48;
			return (
				base +
				[0, 2, 4, 5, 7, 9, 11, 12]["CDEFGABH".indexOf(key.toUpperCase())] +
				(sign === "#" ? 1 : sign === "b" ? -1 : 0)
			);
		});
	});
}
const criterion =
	"Nhấn đủ các nốt cùng cột trong khoảng 150 ms quanh phách. Không thêm nốt. Tự nghe độ ngân và lực nhấn.";
function application(n: number): Exercise {
	const { id, title, a, b } = assignment(n);
	const piece = catalog.find((c) => c.id === id);
	if (!piece) throw Error(id);
	const full = n === 168;
	const byEar = (n >= 93 && n <= 112) || n >= 165;
	const listening = [
		"Nghe xem hai tiếng kề nhau có nối tự nhiên không.",
		"So sánh hai lượt, chọn một điểm tăng hoặc giảm lực rõ ràng.",
		"Nhả pedal ở chỗ đổi nền. Nghe xem tiếng cũ có lẫn vào hòa âm mới không.",
		"Hát bè trên trước rồi nghe xem bè trầm có lấn giai điệu không.",
		"Chọn một điểm thở, nghe lại đuôi câu trước và sau khi sửa.",
	];
	const check =
		listening[Math.floor((n - 93) / 4)] ??
		"Chơi không dừng, giữ nhịp qua điểm nối và nghe hết âm cuối.";
	const prompt = full
		? `Chơi trọn ${title} không dừng để sửa.`
		: `${title} · Ô ${a}–${b}. ${check}`;
	const key = `${lessonId(n)}-2`;
	if (byEar)
		return {
			id: key,
			prompt,
			kind: "self",
			criterion: full
				? "Chơi từ đầu đến cuối ở chế độ Biểu diễn. Nêu một chỗ giữ được mạch và một ô cần sửa."
				: "Trong phòng luyện, chọn Theo nhịp. Thử hai lượt, lượt đầu chơi tự nhiên, lượt sau tập trung vào sắc thái. Tự xác nhận khi đã nghe được sự khác biệt.",
			pattern: [],
			blind: false,
			hand: "TP",
		};
	const start = piece.music.measures[a - 1].start;
	const hand = n === 81 ? "T" : n === 82 || n === 84 ? "P" : undefined;
	const notes = piece.music.notes.filter(
		(t) => t.bar >= a && t.bar <= b && (!hand || hand === t.hand),
	);
	const factor = notes.some((t) => t.tick % ppq !== 0)
		? notes.some((t) => t.tick % (ppq / 2) !== 0)
			? 4
			: 2
		: 1;
	// Slow studies subdivide fast passages. Each small subdivision gets one click.
	const end = Math.min(
		piece.music.measures[b - 1].end,
		start + (16 * ppq) / factor,
	);
	const part = notes
		.filter((t) => t.tick < end)
		.map(
			(t): Target => ({
				...t,
				tick: (t.tick - start) * factor,
				end: (Math.min(t.end, end) - start) * factor,
				bar: 1 + Math.floor(((t.tick - start) * factor) / (4 * ppq)),
			}),
		);
	const pattern = Array.from(
		{ length: ((end - start) * factor) / ppq },
		(_, i) =>
			part.find((t) => t.tick === i * ppq)?.pitch ??
			(part.some((t) => t.tick < i * ppq && t.end > i * ppq) ? -1 : 0),
	);
	return {
		id: key,
		prompt: `${title} · Ô ${a}–${a + Math.ceil((end - start) / 1920) - 1}. ${hand === "T" ? "Chơi bè trái" : hand === "P" ? "Chơi bè phải" : "Ghép hai bè"}${factor > 1 ? `, mỗi phách gốc chia thành ${factor} tiếng đếm` : ""}.`,
		kind: "pulse",
		pattern,
		part,
		hand: hand ?? "TP",
		criterion,
		blind: ends.includes(n),
	};
}
export function advanced(): Lesson[] {
	return workshops.flatMap(([topic, explain, mistake, fix, rows], i) =>
		rows.map(([title, code, action], j) => {
			const n = 25 + 4 * i + j,
				id = lessonId(n);
			const chords = decode(code);
			const pattern = chords.map((c) => c[0]);
			const example = chords
				.map((c) =>
					c
						.map((p) => (p === 0 ? "Nghỉ" : p === -1 ? "Giữ" : studyNote(p)))
						.join("+"),
				)
				.join(" · ");
			const technique: Exercise = {
				id: `${id}-1`,
				prompt: action,
				criterion,
				kind: "pulse",
				blind: false,
				pattern,
				chords,
				hand: "TP",
			};
			return {
				id,
				chapter: chapterOf(n),
				title,
				goal: action,
				explain: `${topic}. ${explain}`,
				example: `Mỗi nhóm là một tiếng đếm. Dấu + chỉ các nốt cùng lúc. ${example}.`,
				mistake,
				fix,
				skill: `piano-${id}`,
				requires: [lessonId(n - 1)],
				version: 1,
				exercises: [technique, application(n)],
			};
		}),
	);
}
