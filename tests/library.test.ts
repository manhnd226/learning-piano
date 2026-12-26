import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMusic, options, maxSize } from "../src/server/import-music";
import { catalog } from "../src/lib/library/catalog";
import { songs } from "../src/lib/library/songs";
import { available, timeline } from "../src/lib/library/model";
import { openDatabase } from "../src/server/database";
import { user } from "../src/server/schema";
import {
	duplicate,
	savePiece,
	findPiece,
	library,
	lastPiece,
	preference,
} from "../src/server/library";

function smf(...tracks: number[][]) {
	return Buffer.concat([
		Buffer.from("MThd"),
		Buffer.from([
			0,
			0,
			0,
			6,
			0,
			Number(tracks.length > 1),
			0,
			tracks.length,
			1,
			224,
		]),
		...tracks.flatMap((t) => [
			Buffer.from("MTrk"),
			Buffer.from([0, 0, 0, t.length + 4, ...t, 0, 255, 47, 0]),
		]),
	]);
}
const single = smf([
	7, 144, 60, 85, 120, 60, 0, 0, 144, 62, 80, 120, 255, 1, 0,
]);
test("Type 0 preserves running status and timing, repairs missing releases", () => {
	const a = parseMusic(single, "test.mid", { grid: 8 });
	const b = parseMusic(single, "test.midi", {
		grid: 32,
		mapping: { "1.1": "P" },
	});
	assert.equal(a.music.notes.length, 2);
	assert.deepEqual(available(a.music), ["both"]);
	assert.deepEqual(available(b.music), ["both", "P"]);
	assert.ok(a.warnings.some((w) => w.includes("Thiếu nhả")));
	assert.equal(a.music.notes[1].end, 247);
	assert.equal(a.music.notes[1].tick, 127);
	assert.equal(b.music.notes[1].tick, 127);
	assert.notEqual(a.music.notes[1].displayTick, b.music.notes[1].displayTick);
	assert.ok(!a.music.xml.includes("fingering"));
	assert.equal(a.id, b.id);
});
test("Type 1 maps both hands, tempo and sustain, excludes drum channel", () => {
	const buffer = smf(
		[131, 96, 255, 81, 3, 15, 66, 64],
		[0, 144, 48, 80, 0, 176, 64, 127, 131, 96, 128, 48, 0, 131, 96, 176, 64, 0],
		[0, 153, 55, 90, 131, 96, 145, 60, 80, 131, 96, 129, 60, 0],
	);
	const a = parseMusic(buffer, "duo.mid", {
		mapping: { "2.1": "T", "3.2": "P", "3.10": "P" },
	});
	const t = timeline(a.music);
	assert.deepEqual(
		t.notes.map((n) => n.hand),
		["T", "P"],
	);
	assert.equal(t.notes[0].soundEnd, 960);
	assert.equal(t.notes[0].end, 480);
	assert.equal(t.milliseconds(480), 500);
	assert.equal(t.position(1500), 960);
	assert.equal(t.measures[0].end, 1920);
	assert.equal(a.duration, 4);
	assert.match(t.xml, /<clef number="1"><sign>G/);
});
test("MusicXML expands repeats, keeps voices, ties and fingering", () => {
	const n = (step: string, voice: number, tie: string) =>
		`<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>4</duration><voice>${voice}</voice>${tie}<notations><technical><fingering>2</fingering></technical></notations></note>`;
	const file = Buffer.from(
		`<score-partwise><part id="P"><measure><attributes><divisions>1</divisions></attributes><barline><repeat direction="forward"/></barline>${n("C", 1, '<tie type="start"/>')}<backup><duration>4</duration></backup>${n("E", 2, "")}</measure><measure>${n("C", 1, '<tie type="stop"/>')}<barline><repeat direction="backward"/></barline></measure></part></score-partwise>`,
	);
	const { music } = parseMusic(file, "b.musicxml");
	assert.deepEqual(
		music.notes.map((n) => [n.tick, n.end, n.voice]),
		[
			[0, 3840, "1"],
			[0, 1920, "2"],
			[3840, 7680, "1"],
			[3840, 5760, "2"],
		],
	);
	assert.equal(music.measures.at(-1)?.end, 7680);
	assert.match(music.xml, /<fingering>2/);
	assert.match(music.xml, /tie type="stop"/);
});
test("Rejects invalid structure, oversized files, paths, external references, unsupported input", () => {
	for (const [file, name] of [
		[single.subarray(0, -1), "bad.mid"],
		[single, "../a.mid"],
		[single, "a.mxl"],
		[single, "a.xml"],
		[Buffer.alloc(maxSize + 1), "big.mid"],
		[Buffer.from("<!DOCTYPE x><score-partwise/>"), "a.xml"],
		[
			Buffer.from('<score-partwise><image source="file"/></score-partwise>'),
			"b.xml",
		],
	] as const)
		assert.throws(() => parseMusic(file, name));
});
test("Catalog attribution, atomic duplicate detection, favorites and owner isolation", () => {
	assert.equal(new Set(catalog.map((p) => p.id)).size, catalog.length);
	for (const item of catalog)
		assert.ok(
			item.evidence &&
				item.credit &&
				item.rights &&
				item.author &&
				item.music.notes.length,
		);
	const db = openDatabase(":memory:");
	try {
		db.insert(user)
			.values({ id: "a", name: "A", email: "a@example.com" })
			.run();
		const p = parseMusic(single, "a.mid");
		const save = () =>
			savePiece(db, "a", p, options.parse({ rights: true }), "a.mid", single);
		const created = save();
		assert.ok(created);
		const { id } = created;
		assert.equal(save(), undefined);
		assert.deepEqual(duplicate(db, "a", p.id), created);
		assert.equal(duplicate(db, "b", p.id), undefined);
		assert.equal(findPiece(db, "b", id), undefined);
		assert.equal(findPiece(db, "a", id)?.music.notes.length, 2);
		preference(db, "a", id, {
			settings: JSON.stringify({ a: 1, b: 1 }),
			updated: 42,
		});
		preference(db, "a", id, { favorite: true });
		assert.ok(library(db, "a").find((c) => c.id === id)?.favorite);
		assert.equal(lastPiece(db, "a")?.id, id);
		assert.equal(lastPiece(db, "b"), null);
	} finally {
		db.$client.close();
	}
});
test("Retains compound meter and flat spelling in the reconstructed staff", () => {
	const xml = Buffer.from(
		"<score-partwise><part><measure><attributes><divisions>2</divisions><time><beats>6</beats><beat-type>8</beat-type></time></attributes><note><pitch><step>B</step><alter>-1</alter><octave>4</octave></pitch><duration>6</duration></note></measure></part></score-partwise>",
	);
	const { music } = parseMusic(xml, "flat.xml");
	assert.equal(music.notes[0].pitch, 70);
	assert.match(music.xml, /<beats>6<\/beats><beat-type>8/);
	assert.match(music.xml, /<step>B<\/step><alter>-1/);
});

test("Songs keep notation, playback and timing in step without key clashes", () => {
	assert.equal(songs.length, 29);
	const all = [...catalog, ...songs];
	assert.equal(new Set(all.map((p) => p.id)).size, all.length);
	const events = (notes: (typeof songs)[number]["music"]["notes"]) =>
		notes
			.map((n) => [n.tick, n.pitch, n.end])
			.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	for (const { id, music, rights, evidence, mood } of songs) {
		assert.ok(rights && evidence && mood, id);
		const read = parseMusic(Buffer.from(music.xml), "song.musicxml").music;
		assert.deepEqual(events(read.notes), events(music.notes), id);
		assert.deepEqual(
			read.measures.map((m) => [m.start, m.end, m.bpm, m.beats, m.unit]),
			music.measures.map((m) => [m.start, m.end, m.bpm, m.beats, m.unit]),
			id,
		);
		const held = new Map<number, number>();
		for (const n of music.notes) {
			assert.ok((held.get(n.pitch) ?? 0) <= n.tick, `${id} ô ${n.bar}`);
			held.set(n.pitch, n.end);
		}
		for (const bar of music.measures.keys())
			for (const hand of ["P", "T"]) {
				for (const tick of new Set(music.notes.map((n) => n.tick))) {
					const chord = music.notes
						.filter(
							(n) => n.bar === bar + 1 && n.hand === hand && n.tick === tick,
						)
						.map((n) => n.pitch);
					if (chord.length)
						assert.ok(Math.max(...chord) - Math.min(...chord) <= 12, id);
				}
			}
	}
});
