import { z } from "zod";
import { hands, modes, names, patient, section } from "./engine";
import { available } from "../library/model";
import { score as original } from "./score";
const bar = z.int().min(1).max(256);
const count = z.int().min(0).max(100000);
export function preferencesFor(score = original) {
	const max = Math.round(score.measures[0].bpm);
	return z
		.strictObject({
			mode: z.enum(Object.keys(modes) as (keyof typeof modes)[]),
			hand: z.enum(Object.keys(hands) as (keyof typeof hands)[]),
			names: z.enum(Object.keys(names) as (keyof typeof names)[]),
			a: bar,
			b: bar,
			bpm: z
				.int()
				.min(Math.ceil(max / 2))
				.max(max),
			loop: z.boolean(),
			staff: z.boolean(),
			fall: z.boolean(),
			fingers: z.boolean(),
			accompany: z.boolean(),
			scale: z.int().min(80).max(130),
		})
		.refine(
			(s) =>
				s.a <= s.b &&
				s.b <= score.measures.length &&
				available(score).includes(s.hand) &&
				(s.staff || s.fall),
		);
}
export const preferences = preferencesFor();
export function attemptFor(score = original, id = "binh-minh", version = 1) {
	return z
		.strictObject({
			clientId: z.uuid(),
			arrangement: z.literal(id),
			version: z.literal(version),
			source: z.enum(["touch", "midi"]),
			settings: preferencesFor(score),
			result: z.strictObject({
				hits: count,
				misses: count,
				extras: count,
				accuracy: z.int().min(0).max(100).nullable(),
				early: count,
				late: count,
				timing: count.max(150).nullable(),
				release: count.nullable(),
				coordination: count.max(300).nullable().optional(),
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
			const n = section(s, score).targets.length;
			return (
				n === r.hits + r.misses &&
				(r.coordination == null ||
					(s.hand === "both" && !patient(s.mode) && r.hits >= 2)) &&
				r.accuracy ===
					(n ? Math.round((100 * r.hits) / (n + r.extras)) : null) &&
				r.early + r.late <= r.hits &&
				(r.hits > 0 || r.release === null) &&
				(patient(s.mode) || r.hits > 0 === (r.timing !== null)) &&
				(!patient(s.mode) ||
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
}
export const attempt = attemptFor();
export type Attempt = z.infer<typeof attempt>;
