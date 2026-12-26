import { getGoal } from "./goal";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import { dailyPlans, owner, attempts } from "./schema";
import { activeLessons, records } from "./learning";
import { library, findPiece } from "./library";
import type { Db } from "./database";
import type { Attempt } from "../lib/practice/attempt";
import {
	advise,
	choosePiece,
	composePlan,
	dayNumber,
	initial,
	type Preferences,
} from "../lib/tutor/coach";
import { preferencesFor } from "../lib/practice/attempt";
import { timeline } from "../lib/library/model";
export const update = z.union([
	z.strictObject({
		minutes: z.union([
			z.literal(15),
			z.literal(30),
			z.literal(45),
			z.literal(60),
		]),
	}),
	z.strictObject({
		focus: z
			.string()
			.refine((v) => v === "auto" || activeLessons().some((l) => l.id === v)),
	}),
	z.strictObject({
		slot: z.int().min(0).max(4),
		state: z.enum(["done", "skip", "open"]),
		href: z.string().max(150),
	}),
]);
export function plan(
	db: Db,
	userId: string,
	change?: z.infer<typeof update>,
	now = Date.now(),
) {
	const zone =
		db.select().from(owner).where(eq(owner.userId, userId)).get()?.timezone ??
		"Asia/Ho_Chi_Minh";
	const day = String(dayNumber(now, zone));
	const row = db
		.select()
		.from(dailyPlans)
		.where(and(eq(dailyPlans.userId, userId), eq(dailyPlans.day, day)))
		.get();
	const prefs: Preferences = row
		? JSON.parse(row.payload)
		: { ...initial, locked: {} };
	const events = records(db, userId),
		lessons = activeLessons();
	// Hide unavailable lesson links after a rollback without losing the saved plan.
	const available = new Set(lessons.map((l) => l.id));
	const effectiveFocus = () =>
		available.has(prefs.focus) ? prefs.focus : "auto";
	const cards = library(db, userId);
	const goal = getGoal(db, userId);
	const piece =
		cards.find((c) => c.id === goal?.piece) ??
		choosePiece(
			cards,
			lessons.filter((l) =>
				events.some(
					(e) =>
						e.lesson === l.id &&
						e.version === l.version &&
						e.step === 2 &&
						e.passed,
				),
			).length,
		);
	const music = findPiece(db, userId, piece.id)?.music;
	if (!music) throw Error("Thiếu bản phối");
	const history = db
		.select({ payload: attempts.payload })
		.from(attempts)
		.where(
			and(
				eq(attempts.userId, userId),
				sql`json_extract(${attempts.payload},'$.arrangement')=${piece.id}`,
			),
		)
		.orderBy(desc(attempts.createdAt), desc(attempts.id))
		.limit(100)
		.all()
		.map((r) => JSON.parse(r.payload) as Attempt)
		.filter((a) => a.version === piece.version);
	const proposed = advise(
		goal
			? history.filter(
					(t) => t.settings.a === goal.a && t.settings.b === goal.b,
				)
			: history,
		Math.round(music.measures[0].bpm),
	);
	const advice =
		proposed &&
		preferencesFor(timeline(music)).safeParse(proposed.settings).success
			? proposed
			: null;
	const generate = () => {
		const locked = { ...prefs.locked };
		for (const [slot, item] of Object.entries(locked)) {
			if (item.href.startsWith("/learn/") && !available.has(item.href.slice(7)))
				delete locked[Number(slot)];
		}
		const focus = effectiveFocus();
		const result = composePlan(
			events,
			lessons,
			{
				...prefs,
				locked,
				focus: goal && focus === "auto" ? goal.lesson : focus,
			},
			now,
			zone,
			piece,
			advice,
		);
		if (goal && !prefs.locked[3]) {
			const item = result.items[3];
			item.reason = `Mục tiêu của bạn · Ô ${goal.a}–${goal.b}. ${item.reason}`;
			if (!advice)
				item.href = `/practice/${goal.piece}?a=${goal.a}&b=${goal.b}`;
		}
		return result;
	};
	if (change) {
		if ("minutes" in change) {
			if (!Object.keys(prefs.locked).length) prefs.minutes = change.minutes;
		} else if ("focus" in change) prefs.focus = change.focus;
		else if (change.state === "open") delete prefs.locked[change.slot];
		else {
			const item = generate().items[change.slot];
			if (item.href === change.href)
				prefs.locked[change.slot] = { ...item, state: change.state };
		}
		const payload = JSON.stringify(prefs);
		db.insert(dailyPlans)
			.values({ day, userId, payload })
			.onConflictDoUpdate({
				target: [dailyPlans.userId, dailyPlans.day],
				set: { payload },
			})
			.run();
	}
	return {
		...generate(),
		minutes: prefs.minutes,
		focus: effectiveFocus(),
		goalPiece: goal,
		piece: piece.id,
		advice,
		pieceTitle: piece.title,
		latest: history[0]?.result.accuracy ?? null,
	};
}
export type Plan = ReturnType<typeof plan>;
