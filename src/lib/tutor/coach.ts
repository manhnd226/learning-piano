import type { Attempt } from "../practice/attempt";
import type { Lesson } from "../learn/course";
import { status, today, type Entry } from "../learn/progress";
import type { Card } from "../library/model";

export const slots = [
	"Khởi động",
	"Ôn tập",
	"Kỹ thuật",
	"Tác phẩm",
	"Tổng kết",
];
export const lengths = {
	15: [2, 3, 5, 4, 1],
	30: [5, 5, 10, 8, 2],
	45: [7, 8, 15, 12, 3],
	60: [10, 10, 20, 16, 4],
};
export type Item = {
	title: string;
	reason: string;
	href: string;
	minutes: number;
	state?: "done" | "skip";
};
export type Preferences = {
	minutes: keyof typeof lengths;
	focus: string;
	locked: Record<number, Item>;
};
export const initial: Preferences = { minutes: 30, focus: "auto", locked: {} };
export function dayNumber(at: number, zone: string) {
	const date = new Intl.DateTimeFormat("sv-SE", {
		timeZone: zone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(at);
	return Date.parse(date) / 86400000;
}
export function reviews(
	events: Entry[],
	lessons: Lesson[],
	now: number,
	zone: string,
) {
	const day = dayNumber(now, zone);
	const schedule = [];
	for (const lesson of lessons) {
		const current = events.filter(
			(e) =>
				e.lesson === lesson.id &&
				e.version === lesson.version &&
				e.step > 0 &&
				e.at <= now,
		);
		if (!status(lesson, current).done) continue;
		let due = 0,
			index = 0;
		const passed = new Set<number>();
		for (const e of current) {
			const date = dayNumber(e.at, zone);
			if (e.passed) passed.add(e.step);
			if (passed.size < 2) continue;
			if (!e.passed) {
				due = date;
				index = 0;
				continue;
			}
			if (date < due) continue;
			due = date + [1, 3, 7, 14][Math.min(3, index++)];
		}
		if (due <= day) schedule.push({ lesson, late: day - due });
	}
	return schedule.sort((a, b) => b.late - a.late);
}
// Attempts are newest first. Never compare different hands, segments or input devices.
export function advise(attempts: Attempt[], target: number) {
	const measured = attempts.filter(
		(a) =>
			["tempo", "stage"].includes(a.settings.mode) &&
			a.result.accuracy !== null &&
			a.result.hits + a.result.misses >= 8 &&
			(a.result.timing !== null || !a.result.hits),
	);
	const first = measured[0];
	if (!first) return null;
	const s = first.settings;
	const previous = measured
		.slice(1)
		.find(
			(a) =>
				a.arrangement === first.arrangement &&
				a.version === first.version &&
				a.source === first.source &&
				a.settings.hand === s.hand &&
				a.settings.mode === s.mode &&
				a.settings.a === s.a &&
				a.settings.b === s.b &&
				a.settings.accompany === s.accompany &&
				a.settings.fall === s.fall &&
				a.settings.staff === s.staff &&
				a.settings.fingers === s.fingers &&
				a.settings.names === s.names &&
				Math.abs(a.settings.bpm - s.bpm) <= s.bpm * 0.05,
		);
	const pair = previous ? [first, previous] : [];
	const settings = { ...s };
	const r = first.result;
	let reason = "Giữ tốc độ và chơi thêm một lượt cùng đoạn để so sánh.";
	if (
		pair.length &&
		pair.every(
			(a) =>
				(a.result.accuracy ?? 0) >= 90 && (a.result.timing ?? Infinity) < 100,
		)
	) {
		settings.bpm = Math.min(target, s.bpm + 5);
		reason = `Hai lượt đúng ít nhất 90%, lệch dưới 100 ms. ${settings.bpm > s.bpm ? "Thử tăng lên" : "Duy trì tốc độ đích"} ${settings.bpm} BPM.`;
	} else if (
		pair.length &&
		pair.every((a) => (a.result.accuracy ?? 100) < 70)
	) {
		settings.bpm = Math.max(Math.ceil(target / 2), Math.round(s.bpm * 0.9));
		settings.a = settings.b = r.worst ?? previous?.result.worst ?? s.a;
		settings.loop = true;
		reason = `Hai lượt dưới 70%. Lặp ô ${settings.a} ở ${settings.bpm} BPM, nghe kỹ phách đầu.`;
	} else if ((r.timing ?? 0) >= 100)
		reason = `Lệch nhịp trung vị ${r.timing} ms. Đếm đều và giữ ${s.bpm} BPM trước khi tăng tốc.`;
	return {
		reason,
		settings,
		source: first.source,
		accuracy: r.accuracy,
		timing: r.timing,
		release: r.release,
		coordination: r.coordination ?? null,
	};
}
export function choosePiece(cards: Card[], completed: number) {
	const levels = ["Nhập môn", "Cơ bản", "Trung cấp", "Nâng cao"];
	const eligible = cards.filter(
		(c) =>
			levels.indexOf(c.level) <= (completed < 24 ? 1 : completed < 92 ? 2 : 3),
	);
	return eligible.sort(
		(a, b) =>
			Number(b.favorite) - Number(a.favorite) ||
			(b.latest ?? 0) - (a.latest ?? 0) ||
			levels.indexOf(a.level) - levels.indexOf(b.level),
	)[0];
}
export function composePlan(
	events: Entry[],
	lessons: Lesson[],
	prefs: Preferences,
	now: number,
	zone: string,
	piece: Card,
	advice: ReturnType<typeof advise>,
) {
	const rec = today(events, lessons);
	const byId = (id: string) => lessons.find((l) => l.id === id) ?? lessons[0];
	const due = reviews(events, lessons, now, zone)[0];
	const weak = lessons
		.map((l) => status(l, events).last)
		.filter((e): e is Entry => !!e && !e.passed && e.hits !== null)
		.sort((a, b) => b.at - a.at)[0];
	const nextSkill = rec.completed === 0 && rec.id === "01" ? "07" : rec.id;
	const focus = byId(
		prefs.focus === "auto" ? (weak?.lesson ?? nextSkill) : prefs.focus,
	);
	const warm = byId(rec.completed && focus.id !== "03" ? "03" : "01");
	const fallback = byId(
		rec.completed && focus.id !== "07" ? "07" : focus.id === "02" ? "04" : "02",
	);
	const lesson = (l: Lesson, reason: string) => ({
		title: l.title,
		reason,
		href: `/learn/${l.id}`,
	});
	const review = due
		? lesson(
				due.lesson,
				due.late
					? `Đã quá hạn ${due.late} ngày. Chỉ ôn một bài hôm nay.`
					: "Đến lịch ôn hôm nay. Chọn Học lại để tự kiểm tra.",
			)
		: lesson(fallback, fallback.goal);
	const tip =
		prefs.focus !== "auto"
			? focus.goal
			: weak
				? `Lần gần nhất có ${weak.errors} lỗi ở bài ${weak.lesson}. ${focus.fix}`
				: focus.id === rec.id
					? rec.reason
					: "Sau khi thử phím, tìm Đô giữa để đặt tay vào vị trí đầu tiên.";
	const items = [
		lesson(
			warm,
			warm.id === "01"
				? "Kiểm tra kết nối bằng một phím hoặc dùng phím mô phỏng."
				: warm.goal,
		),
		review,
		lesson(focus, tip),
		{
			title: piece.title,
			href: `/practice/${piece.id}${advice ? "?coach=1" : ""}`,
			reason:
				(piece.favorite ? "Bản yêu thích. " : "") +
				(advice?.reason ??
					`Luyện ${piece.skill.toLocaleLowerCase("vi")}. Nghe mẫu rồi tập từng ô ở chế độ Chờ đúng nốt.`),
		},
		{
			title: "Nhìn lại buổi tập",
			href: "/#history",
			reason: "Xem lại kết quả. Chọn một điều muốn làm tốt hơn ở buổi sau.",
		},
	].map(
		(item, i): Item =>
			prefs.locked[i] ?? { ...item, minutes: lengths[prefs.minutes][i] },
	);
	const active = byId(items[2].href.split("/").at(-1) ?? focus.id);
	return {
		items,
		goal: active.goal,
		tip: active.fix,
		example: active.example,
		mistake: active.mistake,
	};
}
