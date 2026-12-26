import type { Exercise } from "../learn/course";
import { direction, targets, studyNote } from "../learn/trainer";
import type { InputEvent } from "../midi";
import { ppq } from "../practice/score";

export type LessonContext = {
	lesson: string;
	step: number;
	group: number;
	errors: number;
};
export type Group = {
	tick: number;
	keys: number[];
	cue: string;
	finger?: number;
	hand?: string;
};
const fingers: Record<string, string> = {
	"05-1": "23",
	"05-2": "23",
	"06-1": "234",
	"06-2": "234",
	"09-1": "123",
	"09-2": "32123",
	"10-1": "543",
	"10-2": "3455",
};
export const fingerNames = ["cái", "trỏ", "giữa", "áp út", "út"];
export const pedalActions = ["down", "press", "up", "lift"];
export function groups(task: Exercise): Group[] {
	if (task.kind === "pedal")
		return [
			"Nhấn và giữ Đô giữa.",
			"Giữ Đô và đạp pedal phải.",
			"Giữ pedal, nhả phím Đô.",
			"Nhả pedal để dứt tiếng.",
		].map((cue, i) => ({ tick: i * ppq, keys: i < 3 ? [60] : [], cue }));
	const notes = targets(task);
	return [...new Set(notes.map((n) => n.tick))]
		.sort((a, b) => a - b)
		.map((tick, i) => {
			const at = notes.filter((n) => n.tick === tick);
			const keys = [...new Set(at.map((n) => n.pitch))];
			const finger = Number(fingers[task.id]?.[i]) || undefined;
			const hand =
				task.hand === "T" ||
				(task.hand === "TP" && at.every((n) => n.hand === "T"))
					? "Tay trái"
					: task.hand === "P" ||
							(task.hand === "TP" && at.every((n) => n.hand === "P"))
						? "Tay phải"
						: undefined;
			const names = at
				.map(
					(n) =>
						(hand ? "" : n.hand === "T" ? "Trái " : "Phải ") +
						studyNote(n.pitch),
				)
				.join(" + ");
			const position = task.id.startsWith("05-")
				? ["trái", "phải"][i]
				: task.id.startsWith("06-")
					? (task.hand === "T"
							? ["phải", "giữa", "trái"]
							: ["trái", "giữa", "phải"])[i]
					: undefined;
			const cue = [
				hand,
				finger && `ngón ${fingerNames[finger - 1]}`,
				keys.length > 1 ? (hand ? "nhấn cùng lúc" : "Nhấn cùng lúc") : "nhấn",
				position
					? `phím đen ${position === "giữa" ? "ở giữa" : `bên ${position}`}`
					: names,
			]
				.filter(Boolean)
				.join(" ");
			return { tick, keys, cue, hand, finger };
		});
}
export const actions = {
	sample: "Nghe mẫu",
	slow: "Nghe chậm",
	split: "Chia nhỏ",
	again: "Tập lại",
	hint: "Chỉ phím",
};
export type Action = keyof typeof actions;
export function parseAction(line: string) {
	const normalized = line
		.toLocaleLowerCase("vi")
		.trim()
		.replace(/[.!?]+$/, "")
		.replace(/\s+/g, " ");
	return (Object.keys(actions) as Action[]).find(
		(k) => actions[k].toLocaleLowerCase("vi") === normalized,
	);
}
export function section(length: number, current: number) {
	const start = Math.max(0, Math.min(current, length - 2));
	return { start, end: Math.min(length, start + 2) };
}
export function sampleRange(
	task: Exercise,
	steps: Group[],
	start: number,
	end: number,
) {
	const first = start === 0 ? 0 : steps[start].tick;
	const stop = steps[end]?.tick ?? task.pattern.length * ppq;
	return {
		first,
		stop,
		notes: targets(task).filter((n) => n.tick >= first && n.tick < stop),
	};
}

export function sampleKeys(notes: ReturnType<typeof targets>, tick: number) {
	return [
		...new Set(
			notes.filter((n) => n.tick <= tick && tick < n.end).map((n) => n.pitch),
		),
	];
}

// Deliberately untimed. A chord advances only after all its keys overlapped and were released.
export class Trial {
	index = 0;
	errors = 0;
	feedback = "";
	private held = new Set<number>();
	// A layered keyboard may mirror the same key and pedal on several channels.
	private channels = new Map<number, Set<number>>();
	private complete = false;
	private retry = false;
	constructor(
		readonly steps: Group[],
		readonly pedal: boolean,
		readonly start = 0,
		readonly end = steps.length,
	) {
		this.index = start;
	}
	get done() {
		return this.index === this.end;
	}
	private miss(text: string) {
		this.errors++;
		this.feedback = text;
	}
	private advance() {
		this.index++;
		this.complete = false;
		this.feedback = this.done
			? "Đã tập xong. Thử lại không nhìn gợi ý trong bài chính."
			: "Đúng rồi. Tiếp tục với bước kế tiếp.";
	}
	input(e: InputEvent) {
		if (this.done) return;
		if (e.kind === "clear") {
			let interrupted = false;
			for (const [key, channels] of this.channels) {
				if (channels.delete(e.channel) && channels.size === 0) {
					this.channels.delete(key);
					interrupted = true;
				}
			}
			if (!interrupted) return;
			this.feedback = "Đã ngắt phím. Nhả hết rồi thử lại bước này.";
			this.held.clear();
			this.retry = false;
			this.complete = false;
			if (this.pedal) this.index = 0;
			return;
		}
		if (!this.pedal && e.kind === "pedal") return;
		const key = e.kind === "pedal" ? -1 : e.key;
		const channels = this.channels.get(key) ?? new Set<number>();
		if (e.kind === "down" || (e.kind === "pedal" && e.value >= 64)) {
			const wasHeld = channels.size > 0;
			channels.add(e.channel);
			this.channels.set(key, channels);
			if (wasHeld) return;
		} else {
			if (!channels.delete(e.channel) || channels.size) return;
			this.channels.delete(key);
		}
		if (this.pedal) {
			const action =
				e.kind === "pedal" ? (e.value >= 64 ? "press" : "lift") : e.kind;
			if (
				action === pedalActions[this.index] &&
				(e.kind === "pedal" || e.key === 60)
			)
				this.advance();
			else {
				this.index = 0;
				this.miss("Thả phím và pedal rồi bắt đầu lại từ Đô giữa.");
			}
			return;
		}
		const keys = this.steps[this.index].keys;
		if (e.kind === "down") {
			this.held.add(e.key);
			if (this.retry) return;
			if (!keys.includes(e.key)) {
				this.retry = true;
				this.complete = false;
				const nearest =
					keys
						.filter((k) => !this.held.has(k))
						.sort((a, b) => Math.abs(a - e.key) - Math.abs(b - e.key))[0] ??
					keys[0];
				this.miss(direction(nearest, e.key));
			} else {
				this.complete = keys.every((k) => this.held.has(k));
				this.feedback = this.complete
					? "Đúng rồi. Nhả phím để đi tiếp."
					: "Giữ phím và nhấn thêm " +
						keys
							.filter((k) => !this.held.has(k))
							.map(studyNote)
							.join(", ") +
						".";
			}
		} else if (this.held.delete(e.key)) {
			if (!this.retry && !this.complete) {
				this.retry = true;
				this.miss("Các nốt cần vang cùng lúc. Thả hết rồi ghép lại.");
			}
			if (!this.held.size) {
				if (this.complete && !this.retry) this.advance();
				this.retry = false;
				this.complete = false;
			}
		}
	}
}
