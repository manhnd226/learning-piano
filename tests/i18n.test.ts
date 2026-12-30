import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { en } from "../src/lib/i18n/en";
import { courseEn, lessonsEn, workshopsEn } from "../src/lib/i18n/en-course";
import { libraryEn } from "../src/lib/i18n/en-library";
import { parseLocale, translator } from "../src/lib/i18n/translate";
import { versions } from "../src/lib/learn/course";
import { initial } from "../src/lib/learn/foundation";
import { motions } from "../src/lib/learn/hands";
import {
	assignment,
	chapters,
	groups as themes,
} from "../src/lib/learn/repertoire";
import { rhythm } from "../src/lib/learn/rhythm";
import { studyNote, targets } from "../src/lib/learn/trainer";
import { workshops } from "../src/lib/learn/units";
import { catalog } from "../src/lib/library/catalog";
import { songs } from "../src/lib/library/songs";
import { note } from "../src/lib/midi";
import { command } from "../src/lib/tutor/commands";
import { groups } from "../src/lib/tutor/lesson";
import { chatBody } from "../src/server/gemini";
import { promptFor } from "../src/server/lesson-context";
import type { Plan } from "../src/server/plan";

const tr = translator("en");
// Latin letters that Vietnamese shares with names such as Dvořák or Für Elise.
const names = /Antonín|Dvořák|Für|Frère|solfège|Bình Minh/g;
const vietnamese = /[À-ỹĐđ]/;
const syllable = /(^|[^\p{L}])(Rê|Đô|Sol|Nghỉ|Giữ|phím|tay|bài)(?=$|[^\p{L}])/u;
function check(text: string, where: string) {
	const out = tr(text).replace(names, "");
	assert.ok(
		!vietnamese.test(out) && (!syllable.test(out) || /Do, Re, Mi/.test(out)),
		`${where} chưa dịch: ${text}\n→ ${out}`,
	);
}

test("Mọi nội dung giáo trình và thư viện có bản tiếng Anh", () => {
	for (const [release, lessons] of versions.entries())
		for (const l of lessons) {
			const at = `Bản ${release + 1}, bài ${l.id}`;
			for (const text of [
				l.title,
				l.goal,
				l.explain,
				l.example,
				l.mistake,
				l.fix,
				`${l.id} · ${l.title}`,
			])
				check(text, at);
			for (const task of l.exercises) {
				check(task.prompt, at);
				check(task.criterion, at);
				if (task.kind !== "self")
					for (const g of groups(task)) check(g.cue, `${at} ${task.id}`);
				for (const n of targets(task)) check(studyNote(n.pitch), at);
			}
			for (const m of motions(l.id))
				for (const text of [m.title, ...m.steps.map((s) => s.text)])
					check(text, at);
		}
	for (const piece of [...catalog, ...songs])
		for (const text of [
			piece.title,
			piece.author,
			piece.credit,
			piece.rights,
			piece.style,
			piece.skill,
			piece.level,
			piece.mood ?? "",
			...piece.warnings,
		])
			check(text, piece.id);
	for (let n = 1; n <= 188; n++) check(assignment(n).title, String(n));
	for (const text of [...chapters, ...themes]) check(text, "Giáo trình");
	for (let n = 21; n <= 108; n++) check(note(n), "Phím");
});

test("Bản dịch giữ cùng cấu trúc với giáo trình và không mâu thuẫn", () => {
	assert.deepEqual(
		Object.keys(lessonsEn).sort(),
		[...initial, ...rhythm()].map((l) => l.id).sort(),
	);
	assert.deepEqual(
		workshopsEn.map((w) => w[4].length),
		workshops.map((w) => w[4].length),
	);
	const tables = [en, courseEn, libraryEn];
	for (const [i, table] of tables.entries())
		for (const [key, value] of Object.entries(table)) {
			assert.ok(value.trim(), key);
			assert.ok(!vietnamese.test(value.replace(names, "")), value);
			const slots = (text: string) => (text.match(/\{\d\}/g) ?? []).sort();
			assert.deepEqual(slots(value), slots(key), key);
			for (const other of tables.slice(i + 1))
				if (Object.hasOwn(other, key)) assert.equal(other[key], value, key);
		}
});

// Files whose Vietnamese text is a Gemini prompt, a server log or a thrown bug.
const internal =
	/i18n\/|learn\/(units|rhythm|meter|foundation|course|repertoire)|server\/(lesson-context|screen|auth|readiness|startup|engrave)|assistant-tools/;
const notShown = new Set([
	"Đang",
	"bật đếm nhịp",
	"Thiếu MidiProvider",
	"Thiếu bài học",
	"Thiếu bản phối",
	"Thiếu bài trong chương",
	"Hai tay lệch số ô",
	"Chuyển sang tiếng Việt",
	"ngón {0}",
	"nhấn",
	"nhấn cùng lúc",
	"Nhấn cùng lúc",
	"Giữ phím và nhấn thêm",
]);
const prompt =
	/người học|^Bạn là gia sư piano|^The learner uses|look_at_screen|\[Trạng thái\]|^Sai độ dài ô|^Hiện không có|^Đã làm nổi|^Công cụ|^Đang phát mẫu hoặc|^Đoạn này đã đủ|^Bài pedal không|^Mẫu đã|^Chưa có mô tả|Ứng dụng|^Đã xong lượt thử|^Số lỗi|^Bước \{0\}\/|^Phát âm mẫu|^Không thực hiện|^Chưa đọc được ký hiệu|^Chưa phân được tay ở|^\{0\}Thử|Điều khiển:/i;
test("Mọi chuỗi tiếng Việt trên giao diện có bản tiếng Anh", () => {
	const missing: string[] = [];
	for (const file of readdirSync("src", {
		recursive: true,
		encoding: "utf8",
	})) {
		if (!/\.tsx?$/.test(file) || internal.test(file)) continue;
		const source = ts.createSourceFile(
			file,
			readFileSync(join("src", file), "utf8"),
			ts.ScriptTarget.Latest,
			true,
		);
		const visit = (node: ts.Node) => {
			let key = "";
			const samples: string[] = [];
			if (ts.isTemplateExpression(node)) {
				const fill = (value: (i: number) => string) =>
					node.head.text +
					node.templateSpans.map((s, i) => value(i) + s.literal.text).join("");
				key = fill((i) => `{${i}}`);
				// Try both branches of `${loop ? "Lặp " : ""}`, which may be empty.
				const branch = (side: "whenTrue" | "whenFalse") => (i: number) => {
					const { expression } = node.templateSpans[i];
					if (!ts.isConditionalExpression(expression)) return "7";
					const value = expression[side];
					if (ts.isStringLiteralLike(value)) return value.text;
					return ts.isTemplateExpression(value)
						? value.head.text +
								value.templateSpans.map((s) => `7${s.literal.text}`).join("")
						: "7";
				};
				samples.push(fill(branch("whenTrue")), fill(branch("whenFalse")));
			} else if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) {
				key = node.text;
				samples.push(node.text);
			}
			key = key.trim().replace(/\s*\n\s*/g, " ");
			if (
				vietnamese.test(key.replace(names, "")) &&
				!notShown.has(key) &&
				!prompt.test(key)
			) {
				// Text written directly in JSX would skip translation altogether.
				if (ts.isJsxText(node)) missing.push(`${file} [JSX]: ${key}`);
				for (const sample of samples)
					if (vietnamese.test(tr(sample).replace(names, "")))
						missing.push(`${file}: ${key}\n   → ${tr(sample)}`);
			}
			ts.forEachChild(node, visit);
		};
		visit(source);
	}
	assert.deepEqual(missing, [], missing.join("\n"));
});

test("Tiếng Việt giữ nguyên và câu có biến được dịch cả phần bên trong", () => {
	const vi = translator("vi");
	assert.equal(vi("Ô 3–4"), "Ô 3–4");
	assert.equal(parseLocale("en"), "en");
	assert.equal(parseLocale("fr"), "vi");
	assert.equal(tr("Ô 3–4"), "Bars 3–4");
	assert.equal(tr("Gõ muộn 12 ms"), "Tapping 12 ms late");
	assert.equal(tr("Đúng · 3 / 8"), "Correct · 3 / 8");
	assert.equal(tr("Đô♯4+Mi4 · Nghỉ"), "C♯4+E4 · Rest");
	assert.equal(tr("Mục tiêu · Bình minh · Ô 1–2"), "Goal · Dawn · Bars 1–2");
	assert.equal(
		tr("Bạn vừa chơi Rê4. Thử thấp hơn, sang trái."),
		"You played D4. Try lower, to the left.",
	);
	assert.equal(
		tr("Tay trái ngón út nhấn Đô3"),
		"Left hand, little finger: press C3",
	);
	assert.equal(tr("My own song"), "My own song");
});

test("Lệnh gia sư nhận tiếng Anh và tiếng Việt với cùng giới hạn", () => {
	const limits = { bars: 8, max: 80, hands: ["both", "P", "T"] };
	for (const [english, viet] of [
		["set 60 bpm", "đặt 60 bpm"],
		["set the tempo to 60", "đặt 60 bpm"],
		["loop bar 1", "lặp ô 1"],
		["loop bars 2 to 4", "lặp ô 2 đến 4"],
		["both hands", "chọn hai tay"],
		["Practice the left hand.", "tập tay trái"],
		["turn on count-in", "bật đếm nhịp"],
	]) {
		assert.ok(command(viet, limits), viet);
		assert.deepEqual(command(english, limits), command(viet, limits), english);
	}
	for (const bad of [
		"set 200 bpm",
		"loop bar 9",
		"loop bars 4 to 2",
		"delete everything",
	])
		assert.equal(command(bad, limits), null, bad);
	assert.equal(command("right hand", { ...limits, hands: ["T"] }), null);
});

test("Gemini nhận bài học và yêu cầu ngôn ngữ theo giao diện", () => {
	const plan = { goal: "Mục tiêu", advice: null } as unknown as Plan;
	const system = (locale?: "vi" | "en") =>
		JSON.stringify(chatBody("Hi", plan, locale).systemInstruction);
	assert.doesNotMatch(system(), /always speak and write English/);
	assert.match(system("en"), /always speak and write English/);
	const at = { lesson: "09", step: 1, group: 0, errors: 0 };
	assert.match(promptFor(at) ?? "", /Ba ngón tay phải.*ngón cái nhấn/s);
	assert.match(
		promptFor(at, tr) ?? "",
		/Three right-hand fingers.*Right hand, thumb: press Middle C/s,
	);
});
