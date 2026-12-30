import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { course, versions, validate } from "../src/lib/learn/course";
import { assignment, ends, studies } from "../src/lib/learn/repertoire";
import { catalog } from "../src/lib/library/catalog";
import { songs } from "../src/lib/library/songs";
import { targets } from "../src/lib/learn/trainer";
import { exerciseXml } from "../src/lib/learn/notation";
import { parseMusic } from "../src/server/import-music";
for (const version of versions) validate(version);
assert.deepEqual(
	versions.map((v) => v.length),
	[24, ...ends.slice(1)],
);
assert.equal(new Set(course.map((l) => l.skill)).size, 188);
assert.equal(new Set(studies.map((s) => s[0])).size, 32);
assert.equal(catalog.length, 32);
const fingerprints = new Set<string>();

const events = (notes: (typeof catalog)[number]["music"]["notes"]) =>
	notes
		.map((n) => [n.tick, n.pitch, n.end])
		.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
for (const piece of catalog) {
	const { music } = piece;
	const read = parseMusic(Buffer.from(music.xml), "study.musicxml").music;
	assert.deepEqual(events(read.notes), events(music.notes), piece.id);
	assert.deepEqual(
		read.measures.map((m) => [m.start, m.end, m.bpm]),
		music.measures.map((m) => [m.start, m.end, m.bpm]),
		piece.id,
	);
	fingerprints.add(JSON.stringify(events(music.notes)));
	assert.ok(piece.mood && piece.credit && piece.rights);
}
assert.equal(fingerprints.size, 32);
for (const l of course) {
	const study = assignment(+l.id);
	const piece = [...catalog, ...songs].find((p) => p.id === study.id);
	assert.ok(piece && study.a >= 1 && study.b <= piece.music.measures.length);
	for (const task of l.exercises) {
		const notes = targets(task);
		assert.ok(notes.length <= 64);
		assert.equal(new Set(notes.map((n) => n.id)).size, notes.length);
		assert.ok(
			notes.every((n) => n.pitch >= 21 && n.pitch <= 108 && n.end > n.tick),
		);
		if (+l.id > 24 && task.kind === "pulse") {
			const xml = exerciseXml(task);
			const decoded = parseMusic(Buffer.from(xml), "exercise.xml").music;
			assert.deepEqual(events(decoded.notes), events(notes), task.id);
		}
	}
}
console.log(
	"Đã kiểm tra 188 bài, 376 bài tập và đối chiếu khuông với dữ liệu phát của 32 tác phẩm.",
);

if (process.argv.includes("--matrix")) {
	const methods = {
		keys: "Phím",
		pulse: "Theo nhịp",
		self: "Tự kiểm",
		pedal: "Pedal",
	};
	const rows = course.map((l) => {
		const study = assignment(+l.id);
		const tasks = l.exercises
			.map((t) => `${t.id} · ${methods[t.kind]}`)
			.join(" / ");
		return `| ${l.id} · ${l.title} | ${l.requires.join(", ") || "—"} | ${l.goal} | ${tasks} | ${study.title} · ${l.id === "168" ? "trọn bài" : `ô ${study.a}–${study.b}`} | ${study.bpm} |`;
	});
	writeFileSync(
		"docs/plans/ma-tran-07.md",
		[
			"# Ma trận giáo trình Phase 07",
			"",
			"Bài 169–188 thuộc [chương Tiết tấu](11-tiet-tau.md), học sau bài 44. Tạo lại bằng `pnpm exec tsx scripts/course.ts --matrix`. BPM là tốc độ đích của tác phẩm. Các bài theo nhịp cho phép tập chậm. Xem [trạng thái nghiệm thu](07-noi-dung.md).",
			"",
			"| Bài | Bài nền | Kỹ năng cần đạt | Bài tập và cách kiểm tra | Áp dụng | BPM |",
			"|---|---|---|---|---|---:|",
			...rows,
			"",
		].join("\n"),
	);
}
