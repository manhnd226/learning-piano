import { z } from "zod";
import { hands, modes, names, section } from "./engine";
import { score } from "./score";
const bar = z.int().min(1).max(score.measures.length);
const count = z.int().min(0).max(100000);
export const preferences = z
	.strictObject({
		mode: z.enum(Object.keys(modes) as (keyof typeof modes)[]),
		hand: z.enum(Object.keys(hands) as (keyof typeof hands)[]),
		names: z.enum(Object.keys(names) as (keyof typeof names)[]),
		a: bar,
		b: bar,
		bpm: z.int().min(40).max(80),
		loop: z.boolean(),
		staff: z.boolean(),
		fall: z.boolean(),
		fingers: z.boolean(),
		accompany: z.boolean(),
		scale: z.int().min(80).max(130),
	})
	.refine((s) => s.a <= s.b && (s.staff || s.fall));
export const attempt = z
	.strictObject({
		clientId: z.uuid(),
		arrangement: z.literal("binh-minh"),
		version: z.literal(1),
		source: z.enum(["touch", "midi"]),
		settings: preferences,
		result: z.strictObject({
			hits: count,
			misses: count,
			extras: count,
			accuracy: z.int().min(0).max(100).nullable(),
			early: count,
			late: count,
			timing: count.max(150).nullable(),
			release: count.nullable(),
			worst: bar.nullable(),
		}),
	})
	.refine(({ settings: s, result: r }) => {
		if (
			!score.measures[s.a - 1] ||
			!score.measures[s.b - 1] ||
			s.a > s.b ||
			s.mode === "listen"
		)
			return false;
		const n = section(s).targets.length;
		return (
			n === r.hits + r.misses &&
			r.accuracy === (n ? Math.round((100 * r.hits) / (n + r.extras)) : null) &&
			r.early + r.late <= r.hits &&
			(r.hits > 0 || r.release === null) &&
			(s.mode === "wait" || r.hits > 0 === (r.timing !== null)) &&
			(s.mode !== "wait" ||
				(!r.misses &&
					!r.early &&
					!r.late &&
					r.timing === null &&
					r.release === null)) &&
			(r.misses + r.extras
				? r.worst !== null && r.worst >= s.a && r.worst <= s.b
				: r.worst === null)
		);
	});
export type Attempt = z.infer<typeof attempt>;
