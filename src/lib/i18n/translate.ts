import { en } from "./en";
import { courseEn } from "./en-course";
import { libraryEn } from "./en-library";

export const locales = ["vi", "en"] as const;
export type Locale = (typeof locales)[number];
export type Tr = (text: string) => string;
export const cookieName = "aria.locale";
export const parseLocale = (value: unknown): Locale =>
	value === "en" ? "en" : "vi";

// Vietnamese is the source language. State, stored plans and API replies keep
// the Vietnamese sentence and are translated only where they are displayed, so
// switching language never rewrites data. "{0}" in a key stands for a value.
const entries: Record<string, string> = { ...en, ...courseEn, ...libraryEn };
const counted =
	/^ (nốt|ô|bài|phút|lỗi|mẫu|đúng|thiếu|thừa|sớm|muộn)(?=[ .)]|$)/;
const patterns = Object.keys(entries)
	.filter((k) => /\{\d\}/.test(k))
	.map((k) => {
		const order: number[] = [];
		const pieces = k.split(/(\{\d\})/);
		const source = pieces
			.map((piece, i) => {
				const slot = /^\{(\d)\}$/.exec(piece);
				if (!slot) return piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
				order.push(Number(slot[1]));
				// "{0} nốt" counts notes. Without this it would match "Bảy tên nốt".
				return counted.test(pieces[i + 1] ?? "") ? "(\\d[\\d.,]*)" : "(.*?)";
			})
			.join("");
		return {
			order,
			text: entries[k],
			weight: k.replace(/\{\d\}/g, "").length,
			// The last value may be empty, as in "Lịch sử bài này {0}".
			match: new RegExp(
				`^${source.replace(/ \(\.\*\?\)$/, "(?: (.*?))?")}$`,
				"s",
			),
		};
	})
	// The most specific sentence wins.
	.sort((a, b) => b.weight - a.weight);

const letters: Record<string, string> = {
	Đô: "C",
	Rê: "D",
	Mi: "E",
	Fa: "F",
	Sol: "G",
	La: "A",
	Si: "B",
};
const pitch = /^(Đô|Rê|Mi|Fa|Sol|La|Si)([♯♭]?)(-?\d)?$/;
const cache = new Map<string, string>();

function english(text: string, depth = 0): string {
	const core = text.trim();
	if (!core) return text;
	const cached = cache.get(text);
	if (cached !== undefined) return cached;
	const found = lookup(core, depth);
	const result = found === core ? text : text.replace(core, () => found);
	if (cache.size > 5000) cache.clear();
	cache.set(text, result);
	return result;
}
function lookup(core: string, depth: number): string {
	if (Object.hasOwn(entries, core)) return entries[core];
	const name = pitch.exec(core);
	if (name) return letters[name[1]] + name[2] + (name[3] ?? "");
	if (depth > 5) return core;
	for (const p of patterns) {
		const hit = p.match.exec(core);
		if (!hit) continue;
		const values: string[] = [];
		p.order.forEach((slot, i) => {
			values[slot] = english(hit[i + 1] ?? "", depth + 1);
		});
		return p.text
			.replace(/\{(\d)\}/g, (_, i) => values[Number(i)] ?? "")
			.trim();
	}
	// Skill names are lowercased when used inside a sentence.
	const capital = core[0].toLocaleUpperCase("vi") + core.slice(1);
	if (capital !== core && Object.hasOwn(entries, capital)) {
		const value = entries[capital];
		return value[0].toLowerCase() + value.slice(1);
	}
	// A phrase that closes a longer sentence keeps the full stop.
	if (core.endsWith(".") && core.length > 1) {
		const phrase = lookup(core.slice(0, -1), depth + 1);
		if (phrase !== core.slice(0, -1)) return `${phrase}.`;
	}
	// Runs of notes such as "Đô4+Mi4 · Nghỉ".
	for (const gap of [" · ", " + ", "+", ", "])
		if (core.includes(gap))
			return core
				.split(gap)
				.map((piece) => english(piece, depth + 1))
				.join(gap);
	return core;
}
export const translator = (locale: Locale): Tr =>
	locale === "en" ? (text) => english(text) : (text) => text;
