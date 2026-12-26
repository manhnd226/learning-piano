import { SaxesParser } from "saxes";
import { ppq, type Target } from "../lib/practice/score";
import type { Music, Track } from "../lib/library/model";
import { invalid, ImportError, type Parsed } from "./parser-types";
type Node = {
	name: string;
	a: Record<string, string>;
	text: string;
	kids: Node[];
};
const children = (n: Node, name: string) =>
	n.kids.filter((x) => x.name === name);
const child = (n: Node, name: string) => n.kids.find((x) => x.name === name);
const value = (n: Node, name: string) => child(n, name)?.text.trim();
function number(input: string | undefined, max = 1000000) {
	const v = Number(input);
	if (!Number.isInteger(v) || v < 1 || v > max)
		invalid("Giá trị MusicXML không hợp lệ");
	return v;
}
function tree(data: Buffer, check: () => void) {
	const parser = new SaxesParser();
	const root: Node = { name: "", a: {}, text: "", kids: [] },
		stack = [root];
	parser.on("doctype", () => invalid("Không nhận DTD hoặc tài nguyên ngoài"));
	parser.on("processinginstruction", () => invalid("Không nhận chỉ thị XML"));
	parser.on("opentag", (tag) => {
		check();
		if (
			stack.length > 32 ||
			Object.keys(tag.attributes).some((k) => /href|src|:base/i.test(k)) ||
			/include|image|link|script|entity/i.test(tag.name)
		)
			invalid("XML quá sâu hoặc có tham chiếu ngoài");
		const node: Node = {
			name: tag.name,
			a: tag.attributes,
			text: "",
			kids: [],
		};
		stack[stack.length - 1].kids.push(node);
		stack.push(node);
	});
	parser.on("text", (s) => {
		stack[stack.length - 1].text += s;
	});
	parser.on("closetag", () => {
		stack.pop();
	});
	try {
		const xml = new TextDecoder("utf-8", { fatal: true }).decode(data);
		if (/<!ENTITY|<!DOCTYPE/i.test(xml))
			invalid("Hãy xuất XML không có DTD hoặc thực thể ngoài");
		parser.write(xml).close();
	} catch (e) {
		if (e instanceof ImportError) throw e;
		invalid(`XML lỗi gần dòng ${parser.line}`);
	}
	const score = root.kids[0];
	if (score?.name !== "score-partwise")
		invalid("Cần MusicXML dạng score-partwise");
	return score;
}
function order(bars: Node[]) {
	const result: { index: number; pass: number }[] = [];
	let start = 0;
	for (const [index, bar] of bars.entries()) {
		const lines = children(bar, "barline");
		if (lines.some((l) => child(l, "ending")))
			invalid(`Chưa hỗ trợ khung thay đổi ở ô ${index + 1}`);
		const repeats = lines.flatMap((l) => children(l, "repeat"));
		if (repeats.some((r) => r.a.direction === "forward")) start = index;
		result.push({ index, pass: 1 });
		const back = repeats.find((r) => r.a.direction === "backward");
		if (back) {
			const times = number(back.a.times ?? "2", 8);
			for (let pass = 2; pass <= times; pass++)
				for (let j = start; j <= index; j++) result.push({ index: j, pass });
			start = index + 1;
		}
		if (result.length > 256) invalid("Tối đa 256 ô kể cả dấu lặp");
	}
	return result;
}
export function musicxml(data: Buffer, check: () => void): Parsed {
	const root = tree(data, check);
	const parts = children(root, "part");
	if (!parts.length || parts.length > 16) invalid("Cần từ 1 đến 16 phần nhạc");
	const tracks = new Map<string, Track>(),
		warnings = new Set<string>();
	const notes: Target[] = [],
		measures: Music["measures"] = [],
		tempos = [{ tick: 0, bpm: 80 }],
		pedals: Music["pedals"] = [];
	const play = order(children(parts[0], "measure"));
	const names = children(child(root, "part-list") ?? root, "score-part");
	for (const [pi, part] of parts.entries()) {
		const name =
			value(
				names.find((n) => n.a.id === part.a.id) ?? part,
				"part-name",
			)?.slice(0, 80) ?? `Phần ${pi + 1}`;
		const bars = children(part, "measure");
		if (bars.length !== children(parts[0], "measure").length)
			invalid("Số ô ở các phần nhạc khác nhau");
		const ties = new Map<string, Target>();
		let unit = ppq,
			beats = 4,
			beatUnit = 4,
			start = 0;
		const clefs = new Map<number, string>();
		const resets = new Map<
			number,
			{
				unit: number;
				beats: number;
				beatUnit: number;
				clefs: Map<number, string>;
				bpm: number;
			}
		>();
		for (const [mi, { index, pass }] of play.entries()) {
			const bar = bars[index];
			let at = start,
				high = start,
				onset = start;
			const previous = resets.get(index);
			if (previous) {
				unit = previous.unit;
				beats = previous.beats;
				beatUnit = previous.beatUnit;
				clefs.clear();
				for (const [id, sign] of previous.clefs) clefs.set(id, sign);
				if (pi === 0) tempos.push({ tick: start, bpm: previous.bpm });
			} else
				resets.set(index, {
					unit,
					beats,
					beatUnit,
					clefs: new Map(clefs),
					bpm: tempos.at(-1)?.bpm ?? 80,
				});
			for (const n of bar.kids) {
				check();
				if (n.name === "attributes") {
					if (child(n, "transpose"))
						invalid(`Chưa hỗ trợ chuyển giọng ở ô ${index + 1}`);
					if (value(n, "divisions")) unit = ppq / number(value(n, "divisions"));
					const time = child(n, "time");
					if (time) {
						beats = number(value(time, "beats"), 32);
						beatUnit = number(value(time, "beat-type"), 64);
						if (!Number.isInteger(Math.log2(beatUnit)))
							invalid("Mẫu số chỉ nhịp không hợp lệ");
					}
					for (const c of children(n, "clef")) {
						const sign = value(c, "sign");
						if (sign === "G" || sign === "F")
							clefs.set(number(c.a.number ?? "1", 8), sign);
					}
					continue;
				}
				if (n.name === "sound" || n.name === "direction") {
					const sound = n.name === "sound" ? n : child(n, "sound");
					if (sound?.a.dacapo || sound?.a.dalsegno)
						invalid(`Chưa hỗ trợ nhảy đoạn ở ô ${index + 1}`);
					const dt = child(n, "direction-type"),
						met = dt && child(dt, "metronome");
					const tempo = sound?.a.tempo ?? (met && value(met, "per-minute"));
					if (tempo) {
						const beats =
							met && !sound?.a.tempo
								? ({ half: 2, quarter: 1, eighth: 0.5 }[
										value(met, "beat-unit") ?? "quarter"
									] ?? 1) * (child(met, "beat-unit-dot") ? 1.5 : 1)
								: 1;
						const tick = at + Number(value(n, "offset") ?? 0) * unit;
						if (!Number.isFinite(tick) || tick < start)
							invalid("Vị trí tempo sai");
						tempos.push({ tick, bpm: Number(tempo) * beats });
					}
					if (dt && child(dt, "pedal"))
						warnings.add("Ký hiệu pedal XML chỉ được giữ trong bản gốc.");
					continue;
				}
				if (n.name !== "note" && n.name !== "backup" && n.name !== "forward")
					continue;
				if (child(n, "grace") || child(n, "unpitched") || child(n, "cue"))
					invalid(`Có nốt phụ hoặc bộ gõ chưa hỗ trợ ở ô ${index + 1}`);
				const duration = number(value(n, "duration")) * unit;
				if (n.name === "backup") {
					at -= duration;
					if (at < start - 0.001) invalid(`Bè lùi quá đầu ô ${index + 1}`);
					continue;
				}
				if (n.name === "forward") {
					at += duration;
					high = Math.max(high, at);
					continue;
				}
				if (!child(n, "chord")) {
					onset = at;
					at += duration;
				}
				high = Math.max(high, onset + duration);
				if (child(n, "rest")) continue;
				const p = child(n, "pitch");
				if (!p) invalid(`Thiếu cao độ ở ô ${index + 1}`);
				const step = value(p, "step") ?? "";
				const octave = Number(value(p, "octave")),
					alter = Number(value(p, "alter") ?? 0);
				if (
					!/^[A-G]$/.test(step) ||
					!Number.isInteger(octave) ||
					!Number.isInteger(alter) ||
					Math.abs(alter) > 2
				)
					invalid(`Cao độ sai ở ô ${index + 1}`);
				const pitch = (octave + 1) * 12 + "C D EF G A B".indexOf(step) + alter;
				if (pitch < 21 || pitch > 108)
					invalid(`Nốt ngoài A0–C8 ở ô ${index + 1}`);
				const staff = number(value(n, "staff") ?? "1", 8),
					voice = (value(n, "voice") ?? "1").slice(0, 24),
					key = `${pi + 1}.${staff}`;
				const track = tracks.get(key) ?? {
					key,
					name: `${name} · Khuông ${staff}`,
					count: 0,
					drum: false,
					choice: "?" as const,
				};
				tracks.set(key, track);
				const notation = child(n, "notations"),
					tech = notation && child(notation, "technical");
				const finger = tech && Number(value(tech, "fingering"));
				const types = [
					...children(n, "tie"),
					...children(notation ?? n, "tied"),
				].map((t) => t.a.type);
				const tieId = `${key}:${voice}:${pitch}`;
				const prior = ties.get(tieId);
				if (types.includes("stop")) {
					if (!prior || Math.abs(prior.end - onset) > 0.001)
						invalid(`Dấu nối thiếu đầu ở ô ${index + 1}`);
					prior.end = onset + duration;
					if (!types.includes("start")) ties.delete(tieId);
				} else {
					if (prior) invalid(`Dấu nối chưa khép ở ô ${index + 1}`);
					const note: Target = {
						id: `x${notes.length}`,
						pitch,
						hand: "?",
						track: key,
						voice,
						bar: mi + 1,
						tick: onset,
						end: onset + duration,
						clef: clefs.get(staff),
						spelling: { step, octave, alter },
						finger:
							finger && Number.isInteger(finger) && finger >= 1 && finger <= 5
								? finger
								: undefined,
					};
					notes.push(note);
					track.count++;
					if (types.includes("start")) ties.set(tieId, note);
				}
			}
			const meter = (ppq * 4 * beats) / beatUnit;
			const end =
				bar.a.implicit === "yes" ||
				(!index && high > start && high - start < meter)
					? high
					: start + meter;
			if (
				high > end + 0.01 ||
				end <= start ||
				(pi && Math.abs(measures[mi].end - end) > 0.01)
			)
				invalid(`Độ dài không khớp ở ô ${index + 1}`);
			if (!pi)
				measures.push({
					start,
					end,
					pass,
					beats,
					unit: beatUnit,
					bpm: 80,
					ms: 0,
				});
			start = end;
		}
		if (ties.size) invalid("Dấu nối chưa có nốt kết thúc");
	}
	warnings.add(
		"Khuông tập được dựng lại. Đối chiếu sắc thái, dấu hóa và trang trí với bản gốc.",
	);
	const work = child(root, "work");
	return {
		title: value(root, "movement-title") ?? (work && value(work, "work-title")),
		notes,
		measures,
		tracks: [...tracks.values()],
		tempos,
		pedals,
		warnings: [...warnings],
		format: "MusicXML",
	};
}
