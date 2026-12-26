import { ppq, type Target } from "../lib/practice/score";
import type { Music, Tempo, Track } from "../lib/library/model";
import { invalid, type Parsed } from "./parser-types";
export function midi(data: Buffer, check: () => void): Parsed {
	let i = 0,
		limit = data.length;
	function read(length: number) {
		if (i + length > limit) invalid(`Dữ liệu MIDI bị cắt ở byte ${i}`);
		const start = i;
		i += length;
		return data.subarray(start, i);
	}
	function num(n = 1) {
		return read(n).readUIntBE(0, n);
	}
	function variable() {
		let value = 0;
		for (let n = 0; n < 4; n++) {
			const b = num();
			value = value * 128 + (b & 127);
			if (b < 128) return value;
		}
		return invalid(`Độ dài MIDI sai ở byte ${i}`);
	}
	if (read(4).toString() !== "MThd" || num(4) !== 6)
		invalid("Sai đầu tệp MIDI");
	const format = num(2),
		count = num(2),
		division = num(2);
	if (
		format > 1 ||
		!count ||
		count > 64 ||
		(!format && count !== 1) ||
		!division ||
		division >= 32768
	)
		invalid("Chỉ nhận MIDI loại 0 hoặc 1 dùng PPQ, tối đa 64 track");
	const notes: Target[] = [],
		tracks: Track[] = [],
		pedals: Music["pedals"] = [],
		tempos: Tempo[] = [],
		meters: { tick: number; length: number; beats: number; unit: number }[] =
			[];
	const warnings = new Set<string>();
	let last = 0;
	for (let t = 1; t <= count; t++) {
		if (read(4).toString() !== "MTrk") invalid(`Thiếu track ${t}`);
		const size = num(4);
		limit = i + size;
		if (limit > data.length) invalid(`Track ${t} bị cắt`);
		let name = `Track ${t}`,
			lastStatus = 0,
			raw = 0,
			ended = false;
		const held = new Map<number, Target[]>(),
			channels = new Map<number, Track>(),
			program = new Map<number, number>();
		while (i < limit) {
			check();
			raw += variable();
			const tick = (raw * ppq) / division;
			if (tick > ppq * 4096) invalid("Bài quá dài");
			last = Math.max(last, tick);
			let status = num();
			if (status < 128) {
				if (!lastStatus) invalid(`Thiếu trạng thái MIDI ở byte ${i}`);
				i--;
				status = lastStatus;
			}
			lastStatus = status < 240 ? status : 0;
			if (status === 255) {
				const type = num(),
					bytes = read(variable());
				if (type === 47) {
					if (bytes.length || i !== limit) invalid("Cuối track không hợp lệ");
					ended = true;
				}
				if (type === 3) name = bytes.toString("utf8", 0, 100).trim() || name;
				if (type === 81) {
					if (bytes.length !== 3 || !bytes.readUIntBE(0, 3))
						invalid("Tempo MIDI không hợp lệ");
					tempos.push({ tick, bpm: 60000000 / bytes.readUIntBE(0, 3) });
				}
				if (type === 88) {
					if (bytes.length !== 4 || bytes[1] > 5 || !bytes[0])
						invalid("Số chỉ nhịp không hợp lệ");
					meters.push({
						tick,
						beats: bytes[0],
						unit: 2 ** bytes[1],
						length: (ppq * 4 * bytes[0]) / 2 ** bytes[1],
					});
				}
				continue;
			}
			if (status === 240 || status === 247) {
				read(variable());
				continue;
			}
			if (status >= 240) invalid("Sự kiện MIDI chưa hỗ trợ");
			const kind = status >> 4,
				ch = status & 15,
				a = num(),
				b = kind === 12 || kind === 13 ? 0 : num();
			if (a > 127 || b > 127) invalid(`Sai dữ liệu MIDI ở byte ${i}`);
			const key = `${t}.${ch + 1}`;
			if (kind === 12) program.set(ch, a);
			if (kind === 11 && a === 64)
				pedals.push({ tick, track: key, down: b >= 64 });
			if (kind !== 8 && kind !== 9) continue;
			const id = ch * 128 + a;
			if (kind === 9 && b) {
				let track = channels.get(ch);
				if (!track) {
					track = {
						key,
						name: `${name} · Kênh ${ch + 1}`,
						count: 0,
						drum: ch === 9,
						choice: ch === 9 || (program.get(ch) ?? 0) > 7 ? "off" : "?",
					};
					channels.set(ch, track);
					tracks.push(track);
				}
				track.count++;
				if (ch === 9) continue;
				if (a < 21 || a > 108) {
					warnings.add("Đã bỏ nốt ngoài 88 phím A0–C8.");
					continue;
				}
				const n: Target = {
					pitch: a,
					tick,
					end: 0,
					hand: "?",
					track: key,
					id: `m${notes.length}`,
					bar: 0,
					velocity: b,
				};
				notes.push(n);
				if (notes.length > 4096) invalid("Tối đa 4.096 nốt");
				const list = held.get(id) ?? [];
				list.push(n);
				held.set(id, list);
			} else {
				const n = held.get(id)?.shift();
				if (n) n.end = Math.max(tick, n.tick + 1);
			}
		}
		if (!ended) invalid(`Thiếu dấu kết thúc track ${t}`);
		limit = data.length;
	}
	if (i !== limit) invalid("Có dữ liệu thừa sau track cuối");
	for (const note of notes) {
		if (!note.end) {
			note.end = Math.max(note.tick + 1, Math.min(last, note.tick + ppq));
			warnings.add("Thiếu nhả phím. Đã giới hạn nốt đó trong một phách.");
		}
		last = Math.max(last, note.end);
	}
	if (!tracks.some((t) => t.choice !== "off"))
		for (const tr of tracks) if (!tr.drum) tr.choice = "?";
	if (tracks.some((t) => t.drum)) warnings.add("Đã loại kênh trống số 10.");
	const measures: Music["measures"] = [];
	meters.sort((a, b) => a.tick - b.tick);
	for (let start = 0; start < last; ) {
		if (measures.length >= 256) invalid("Tối đa 256 ô nhịp");
		const meter = meters.findLast((m) => m.tick <= start);
		const len = meter?.length ?? ppq * 4;
		const end = Math.min(
			start + len,
			meters.find((m) => m.tick > start)?.tick ?? Infinity,
		);
		measures.push({
			start,
			end,
			beats: meter?.beats ?? 4,
			unit: meter?.unit ?? 4,
			pass: 1,
			bpm: 120,
			ms: 0,
		});
		start = end;
	}
	for (const n of notes) n.bar = 1 + measures.findIndex((m) => m.end > n.tick);
	return {
		notes,
		measures,
		tempos: [{ tick: 0, bpm: 120 }, ...tempos],
		tracks,
		pedals,
		warnings: [...warnings],
		format: "MIDI",
	};
}
