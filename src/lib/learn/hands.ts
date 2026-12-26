import { layout } from "../music/geometry";
import type { Hand } from "../practice/score";

// C3 to G5, wide enough for an octave shift of either hand.
export const board = layout(48, 79);
export const whites = board.keys
	.filter((k) => !k.black)
	.sort((a, b) => a.x - b.x);
/** White keys visible at once. */
export const span = 12;

export type Pose = {
	/** White key under the leftmost finger when the hand is open. */
	base: number;
	/** How far the thumb has passed under the palm, in white keys. */
	tuck: number;
	/** Distance below the playing position. */
	away: number;
	lift: number;
	/** How far each finger, thumb first, is pressed. */
	press: number[];
};
export type Step = Pose & {
	text: string;
	/** Leftmost white key of the area the hand is about to cover. */
	goal?: number;
	move: number;
	hold: number;
};
export type Motion = {
	id: string;
	title: string;
	hand: Hand;
	from: number;
	steps: Step[];
};

function build(hand: Hand, start: number) {
	const steps: Step[] = [];
	let at = { base: start, tuck: 0, away: 0, lift: 0 };
	const up = [0, 0, 0, 0, 0];
	function add(
		text: string,
		change: Partial<typeof at> & {
			finger?: number;
			goal?: number;
			move?: number;
			hold?: number;
		} = {},
	) {
		const { finger, goal, move = 900, hold = 900, ...place } = change;
		at = { ...at, ...place };
		steps.push({
			...at,
			text,
			goal,
			move,
			hold,
			press: up.map((_, i) => Number(i + 1 === finger)),
		});
	}
	const first = hand === "P" ? 1 : 5;
	const c = (b: number) => names[b % 7];
	const play = (fingers: number[], text?: string) => {
		for (const finger of fingers)
			add(text ?? `Ngón ${finger} nhấn ${c(key(hand, at, finger))}.`, {
				finger,
				move: 240,
				hold: 560,
			});
	};
	const place = () => {
		add("Thả lỏng tay. Các ngón cong nhẹ.", {
			away: 80,
			lift: 1,
			goal: start,
			hold: 800,
		});
		add(
			`Đặt ngón ${first} lên ${c(start)}. Mỗi ngón kế tiếp nằm trên một phím trắng.`,
			{ away: 0, lift: 0, move: 1400, hold: 1700 },
		);
	};
	const shift = (goal: number) => {
		add("Nhìn phím đích trước. Tay chưa rời đi.", {
			goal,
			move: 300,
			hold: 1500,
		});
		add("Nhấc nhẹ cả bàn tay.", { goal, lift: 1, move: 500, hold: 300 });
		add("Dời cả cẳng tay. Không với bằng một ngón.", {
			goal,
			base: goal,
			move: 1300,
			hold: 300,
		});
		add(`Hạ tay, chạm ngón ${first} vào ${c(goal)} rồi mới nhấn.`, {
			goal,
			lift: 0,
			move: 500,
			hold: 1200,
		});
	};
	// Only written for the right hand going up from the third finger.
	const under = () => {
		const goal = at.base + 3;
		add(
			`Ngón 3 còn giữ ${c(at.base + 2)}. Đưa ngón 1 xuống dưới lòng bàn tay sang ${c(goal)}.`,
			{ finger: 3, tuck: 3, goal, move: 1500, hold: 1100 },
		);
		add(`Ngón 1 nhấn ${c(goal)}.`, { finger: 1, goal, move: 260, hold: 700 });
		add(`Bàn tay đi theo. Ngón 1 vẫn ở ${c(goal)}.`, {
			finger: 1,
			base: goal,
			tuck: 0,
			move: 1200,
			hold: 700,
		});
	};
	const over = () => {
		const thumb = at.base;
		const goal = thumb - 3;
		add(
			`Ngón 1 còn giữ ${c(thumb)}. Đưa ngón 3 vắt qua ngón cái sang ${c(goal + 2)}.`,
			{ finger: 1, base: goal, tuck: 3, goal, move: 1500, hold: 1100 },
		);
		add(`Ngón 3 nhấn ${c(goal + 2)}.`, {
			finger: 3,
			goal,
			move: 260,
			hold: 700,
		});
		add(`Đưa ngón 1 về ${c(goal)}. Ngón 3 vẫn giữ ${c(goal + 2)}.`, {
			finger: 3,
			tuck: 0,
			move: 1200,
			hold: 700,
		});
	};
	return { steps, add, play, place, shift, under, over };
}
const names = ["Đô", "Rê", "Mi", "Fa", "Sol", "La", "Si"];

function motion(
	id: string,
	title: string,
	hand: Hand,
	start: number,
	from: number,
	write: (b: ReturnType<typeof build>) => void,
): Motion {
	const b = build(hand, start);
	b.place();
	write(b);
	return { id, title, hand, from, steps: b.steps };
}
const still = "Giữ yên bàn tay. Chỉ từng ngón nhấn xuống.";

// Fingerings follow the notes of the first exercise unless noted.
const lessons: Record<string, Motion[]> = {
	"09": [motion("p3", "Tay phải", "P", 7, 5, (b) => b.play([1, 2, 3]))],
	"10": [motion("t3", "Tay trái", "T", 0, 0, (b) => b.play([5, 4, 3]))],
	"21": [
		motion("p5", "Tay phải", "P", 7, 5, (b) =>
			b.play([1, 2, 3, 4, 5, 4, 3, 2, 1], still),
		),
		motion("t5", "Tay trái", "T", 0, 0, (b) =>
			b.play([5, 4, 3, 2, 1, 2, 3, 4, 5], still),
		),
	],
	"53": [
		motion("near", "Đô sang Sol", "T", 0, 0, (b) => {
			b.play([5, 3]);
			b.shift(4);
			b.play([5, 4]);
		}),
		motion("far", "Xa một quãng tám", "T", 0, 0, (b) => {
			b.play([5]);
			b.shift(7);
			b.play([5]);
		}),
	],
	"54": [
		motion("near", "Đô sang Sol", "P", 7, 5, (b) => {
			b.play([1, 3]);
			b.shift(11);
			b.play([1, 2]);
		}),
		motion("far", "Xa một quãng tám", "P", 7, 7, (b) => {
			b.play([1]);
			b.shift(14);
			b.play([1]);
		}),
	],
	"55": [
		motion("t", "Tay trái", "T", 0, 0, (b) => {
			b.play([5]);
			b.shift(3);
			b.play([5]);
		}),
		motion("p", "Tay phải", "P", 7, 6, (b) => {
			b.play([3, 5]);
			b.shift(12);
			b.play([1, 3]);
		}),
	],
	"56": [
		motion("t", "Tay trái", "T", 3, 0, (b) => {
			b.play([5]);
			b.shift(0);
			b.play([5]);
		}),
		motion("p", "Tay phải", "P", 10, 5, (b) => {
			b.play([3, 2]);
			b.shift(7);
			b.play([3, 1]);
		}),
	],
	"69": [
		motion("up", "Tay phải", "P", 7, 5, (b) => {
			b.play([1, 2, 3]);
			b.under();
			b.play([2]);
		}),
	],
	"70": [
		motion("turn", "Tay phải", "P", 7, 5, (b) => {
			b.play([3]);
			b.under();
			b.play([2, 1]);
			b.over();
		}),
	],
	"71": [
		motion("up", "Tay phải", "P", 7, 5, (b) => {
			b.play([1, 2, 3]);
			b.under();
			b.play([2, 3, 4, 5]);
		}),
	],
	"72": [
		motion("down", "Tay phải", "P", 10, 5, (b) => {
			b.play([5, 4, 3, 2, 1]);
			b.over();
			b.play([2, 1]);
		}),
	],
};
export function motions(lesson: string) {
	return lessons[lesson] ?? [];
}

/** White key index under a finger, numbered 1 for the thumb. */
export function key(
	hand: Hand,
	pose: Pick<Pose, "base" | "tuck">,
	finger: number,
) {
	const reach = finger - 1 + (finger === 1 ? pose.tuck : 0);
	return Math.round(pose.base + (hand === "P" ? reach : 4 - reach));
}

/** Eased position within a step. The first step never glides in from the last. */
export function pose(steps: Step[], index: number, ms: number): Pose {
	const to = steps[index];
	const from = steps[index - 1] ?? to;
	const t = Math.min(1, Math.max(0, ms / to.move));
	const f = t * t * (3 - 2 * t);
	const mix = (a: number, b: number) => a + (b - a) * f;
	return {
		base: mix(from.base, to.base),
		tuck: mix(from.tuck, to.tuck),
		away: mix(from.away, to.away),
		lift: mix(from.lift, to.lift),
		press: to.press.map((p, i) => mix(from.press[i], p)),
	};
}
