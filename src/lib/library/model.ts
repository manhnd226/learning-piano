import { ppq, type Target } from "../practice/score";
import type { Settings } from "../practice/engine";
export type Tempo = { tick: number; bpm: number };
export type Measure = {
	beats?: number;
	unit?: number;
	start: number;
	end: number;
	bpm: number;
	pass: number;
	ms: number;
};
export type Music = {
	notes: Target[];
	measures: Measure[];
	xml: string;
	tempos: Tempo[];
	pedals: { track: string; tick: number; down: boolean }[];
	grid?: number;
};
export type Piece = {
	mood?: string;
	id: string;
	title: string;
	author: string;
	credit: string;
	rights: string;
	evidence: string;
	style: string;
	skill: string;
	level: string;
	format: "MIDI" | "MusicXML" | "Aria";
	version: number;
	music: Music;
	warnings: string[];
};
// Imported pieces use a UUID, built-in pieces a readable slug.
export const personal = (id: string) => /^[\da-f]{8}-[\da-f-]{27}$/.test(id);
export type Card = Omit<Piece, "music"> & {
	duration: number;
	bars: number;
	count: number;
	favorite: boolean;
	latest?: number;
	resume?: Settings;
};
export type Track = {
	key: string;
	name: string;
	count: number;
	drum: boolean;
	choice: Mapping;
};
export type Mapping = "T" | "P" | "?" | "off";
export type Preview = {
	id: string;
	title: string;
	tracks: Track[];
	music: Music;
	warnings: string[];
	format: "MIDI" | "MusicXML";
	duration: number;
};
export function timeline(music: Music) {
	const changes: { tick: number; bpm: number; ms: number }[] = [];
	for (const mark of music.tempos) {
		const prev = changes.at(-1);
		changes.push({
			...mark,
			ms: prev
				? prev.ms + ((mark.tick - prev.tick) * 60000) / ppq / prev.bpm
				: 0,
		});
	}
	const milliseconds = (tick: number) => {
		const change = changes.findLast((m) => m.tick <= tick) ?? changes[0];
		return change.ms + ((tick - change.tick) * 60000) / ppq / change.bpm;
	};
	const position = (ms: number) => {
		const change = changes.findLast((m) => m.ms <= ms) ?? changes[0];
		return change.tick + ((ms - change.ms) * ppq * change.bpm) / 60000;
	};
	const measureAt = (tick: number) =>
		music.measures.findLast((m) => m.start <= tick) ?? music.measures[0];
	return { ...music, milliseconds, position, measureAt };
}
export function seconds(music: Music) {
	return Math.ceil(
		timeline(music).milliseconds(music.measures.at(-1)?.end ?? 0) / 1000,
	);
}
export function duration(n: number) {
	return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}
export function available(music: Pick<Music, "notes">) {
	const h = new Set(music.notes.map((n) => n.hand));
	return h.has("?") ? ["both"] : ["both", ...h];
}
