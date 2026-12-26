import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { transpile, ModuleKind, ScriptTarget } from "typescript";
import assert from "node:assert/strict";
import type { ClickTrack } from "../src/lib/music/clock";
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"],
});
try {
	const page = await browser.newPage();
	const source = transpile(readFileSync("src/lib/music/clock.ts", "utf8"), {
		target: ScriptTarget.ES2022,
		module: ModuleKind.CommonJS,
	});
	await page.addScriptTag({ content: `window.exports={};${source}` });
	const result = await page.evaluate(async () => {
		const audio = new AudioContext();
		await audio.resume();
		const Clock = (
			window as unknown as { exports: { ClickTrack: typeof ClickTrack } }
		).exports.ClickTrack;
		return new Promise<{ count: number; drift: number; late: number }>(
			(resolve) => {
				let first = 0,
					count = 0,
					late = 0;
				const track = new Clock(audio, (p) => {
					if (!count) first = p.time;
					count++;
					late = Math.max(late, audio.currentTime - p.time);
					if (p.index === 810) {
						const drift = p.time - first - 600;
						queueMicrotask(() => {
							track.stop();
							void audio.close();
							resolve({ count, drift, late });
						});
					}
				});
				track.bpm = 81;
				track.start(false);
				setTimeout(() => {
					track.stop();
					resolve({ count, drift: Infinity, late });
				}, 620000);
			},
		);
	});
	console.log(result);
	assert.equal(result.count, 811);
	assert(Math.abs(result.drift) < 0.001);
} finally {
	await browser.close();
}
