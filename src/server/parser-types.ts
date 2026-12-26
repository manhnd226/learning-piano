import type { Music, Track } from "../lib/library/model";
export type Parsed = Omit<Music, "xml"> & {
	tracks: Track[];
	warnings: string[];
	format: "MIDI" | "MusicXML";
	title?: string;
	sourceBars?: string[];
};
export class ImportError extends Error {}
export function invalid(message: string): never {
	throw new ImportError(`${message}. Hãy kiểm tra hoặc xuất lại tệp.`);
}
