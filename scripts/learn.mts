import { testCoach } from "./lesson-coach.mts";
import { DatabaseSync } from "node:sqlite";
import { testTutor } from "./tutor.mts";
import { testAssistant } from "./assistant.mts";
import { testLibrary } from "./library.mts";
import { chromium, webkit, type Page } from "playwright";
import { once } from "node:events";
import { writeFileSync, readFileSync } from "node:fs";
import { randomBytes, randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { realpathSync, cpSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";

import { join } from "node:path";
import { spawn, execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const baseURL = "http://localhost:3199";
mkdirSync("test-results", { recursive: true });
const cwd = mkdtempSync(join(realpathSync(tmpdir()), "aria-lessons-"));
const email = "learner@localhost.test",
	password = randomUUID();
const env = {
	...process.env,
	PWD: cwd,
	GEMINI_API_KEY: "test-only-fake-key",
	GEMINI_CHAT_MODEL: "gemini-test-chat",
	GEMINI_LIVE_MODEL: "gemini-test-live",
	GEMINI_FREE_CONFIRMED: "true",
	APP_ENV: "test",
	DATABASE_PATH: join(cwd, "test.db"),
	BETTER_AUTH_URL: baseURL,
	BETTER_AUTH_SECRET: randomUUID(),
	ALLOWED_EMAIL: email,
	LOCAL_PASSWORD: password,
	NEXT_TELEMETRY_DISABLED: "1",
};
const browsers = [];
let server: ReturnType<typeof spawn> | undefined;
try {
	if (
		await fetch(baseURL)
			.then(() => true)
			.catch(() => false)
	)
		throw Error("Cổng 3199 đang bận");
	for (const name of [
		"src",
		"scripts",
		"public",
		"drizzle",
		"package.json",
		"pnpm-lock.yaml",
		"pnpm-workspace.yaml",
		"next.config.ts",
		"postcss.config.mjs",
		"tsconfig.json",
	])
		cpSync(name, join(cwd, name), { recursive: true });
	execFileSync("pnpm", ["install", "--offline", "--frozen-lockfile"], {
		cwd,
		env,
	});
	execFileSync("pnpm", ["seed"], { cwd, env });
	async function startServer() {
		server = spawn(
			"node",
			[
				realpathSync(join(cwd, "node_modules/next/dist/bin/next")),
				"dev",
				"-H",
				"127.0.0.1",
				"-p",
				"3199",
			],
			{
				cwd,
				env: {
					...env,
					NODE_PATH: join(cwd, "node_modules/.pnpm/node_modules"),
				},
				stdio: "inherit",
				detached: true,
			},
		);
		for (let n = 0; n < 24; n++) {
			if (
				await fetch(`${baseURL}/login`)
					.then((r) => r.ok)
					.catch(() => false)
			)
				break;
			await new Promise((resolve) => setTimeout(resolve, 500));
		}
	}
	await startServer();
	const browser = await chromium.launch({
		channel: process.env.CHROME_CHANNEL || "chrome",
		args: ["--mute-audio"],
	});
	browsers.push(browser);
	const errors: string[] = [];
	const context = await browser.newContext({ baseURL });
	const page = await context.newPage();
	async function login(p: Page) {
		p.setDefaultTimeout(10000);
		p.on("pageerror", (e) => errors.push(e.message));
		await p.goto("/login");
		await p.locator('button[type="submit"]:enabled').waitFor();
		await p.fill("#email", email);
		await p.fill("#password", password);
		await p.getByRole("button", { name: "Đăng nhập" }).click();
		await p.waitForURL(`${baseURL}/`);
		await p.getByText("Đã đồng bộ", { exact: true }).waitFor();
	}
	assert.equal((await page.request.get("/api/today")).status(), 401);
	assert.equal(
		(await page.request.get("/api/arrangements/test?original=1")).status(),
		401,
	);
	assert.equal((await page.request.get("/api/tutor/plan")).status(), 401);
	await login(page);
	const button = (p: Page, name: string) =>
		p.getByRole("button", { name, exact: true });
	const synced = (p: Page) =>
		p.getByText("Đã đồng bộ", { exact: true }).waitFor();
	const capture = async (name: string) => {
		for (const [width, height] of [
			[1366, 768],
			[1024, 768],
			[768, 1024],
			[390, 844],
		]) {
			await page.setViewportSize({ width, height });
			await page.waitForTimeout(120);
			await page.screenshot({
				path: `test-results/${name}-${width}.png`,
				fullPage: true,
			});
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
				`${name} overflows at ${width}`,
			);
		}
		await page.setViewportSize({ width: 1024, height: 768 });
	};
	mkdirSync("test-results", { recursive: true });
	await capture("today");
	await testCoach(page);
	await testAssistant(page);
	await testTutor(page, capture);
	const savedMusic = await testLibrary(page, capture);
	await page.getByRole("link", { name: "Bắt đầu học" }).click();
	await button(page, "Vào bài tập").click();
	await button(page, "Tôi đã làm được").click();
	await synced(page);
	const play = async (p: Page, key: number) => {
		const board = p.locator(".keys");
		const box = await board.boundingBox();
		assert.ok(box);
		await board.click({
			position: { x: ((key + 0.5) * box.width) / 15, y: box.height * 0.87 },
		});
	};
	await button(page, "Bắt đầu").click();
	await play(page, 7);
	await page.getByText("Hoàn thành bài 01").waitFor();
	await synced(page);
	assert.equal((await (await page.request.get("/api/today")).json()).id, "02");
	await page.goto("/learn");
	await synced(page);
	await capture("catalog");
	await page.goto("/learn/54");
	const caption = page.locator(".hand-motion figcaption");
	await caption.getByText(/Đặt ngón 1 lên Đô/).waitFor();
	await button(page, "Dừng hình").click();
	const frozen = await page.locator(".hand-scene").innerHTML();
	await page.waitForTimeout(400);
	assert.equal(await page.locator(".hand-scene").innerHTML(), frozen);
	await button(page, "Xa một quãng tám").click();
	await button(page, "Dừng hình").click();
	await button(page, "Động tác trước").click();
	await caption.getByText("Ngón 1 nhấn Đô.").waitFor();
	await button(page, "Động tác trước").click();
	await caption.getByText(/Hạ tay, chạm ngón 1/).waitFor();
	await capture("hands");
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/learn/09");
	await button(page, "Xem động tác").waitFor();
	await caption.getByText(/Đặt ngón 1 lên Đô/).waitFor();
	await page.waitForTimeout(400);
	assert.equal(await button(page, "Dừng hình").count(), 0);
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto("/learn/07");
	await synced(page);
	await capture("middle-c");
	await button(page, "Vào bài tập").click();
	await synced(page);
	await capture("middle-keys");
	const atStep = (name: string) =>
		page.locator(".steps li[aria-current]", { hasText: name }).waitFor();
	await page.keyboard.press("ArrowRight");
	await page.getByText("Hoàn thành Bài tập 1 để mở Bài tập 2.").waitFor();
	await page.keyboard.press("ArrowLeft");
	await atStep("Tìm hiểu");
	await button(page, "Vào bài tập").click();
	await atStep("Bài tập 1");
	const guide = page.getByRole("switch", { name: "Chỉ phím" });
	for (const width of [1366, 1024, 768, 390]) {
		await page.setViewportSize({ width, height: 768 });
		for (const checked of [true, false]) {
			await page.waitForTimeout(230);
			const [left, right] = await guide.evaluate((el) => {
				const track = el.getBoundingClientRect();
				const knob = el.firstElementChild?.getBoundingClientRect();
				if (!knob) throw Error("Thiếu nút gạt");
				return [knob.left - track.left, track.right - knob.right];
			});
			assert.deepEqual([left, right], checked ? [20, 4] : [4, 20]);
			await guide.click();
		}
	}
	await page.setViewportSize({ width: 1024, height: 768 });
	await button(page, "Bắt đầu").click();
	await page.keyboard.press("ArrowLeft");
	await page.getByText("Dừng lượt tập trước khi chuyển bước.").waitFor();
	await atStep("Bài tập 1");
	await play(page, 0);
	// Arrows pick a note while the on-screen piano has focus.
	await page.keyboard.press("ArrowLeft");
	await atStep("Bài tập 1");
	await page.getByText(/khác quãng tám/).waitFor();
	await play(page, 7);
	await page.getByText(/Tự tìm Đô giữa và nhả/).waitFor();
	await synced(page);
	const tablet = await webkit.launch();
	browsers.push(tablet);
	const second = await tablet.newPage({
		baseURL,
		viewport: { width: 768, height: 1024 },
		hasTouch: true,
	});
	await login(second);
	await second.goto("/learn/70");
	await second.getByText(/xuống dưới lòng bàn tay sang Fa/).waitFor();
	await second.goto("/learn/07");
	await synced(second);
	await second.getByText(/Tự tìm Đô giữa và nhả/).waitFor();
	assert.equal(
		await second.getByRole("switch", { name: "Chỉ phím" }).count(),
		0,
	);
	await second.context().setOffline(true);
	await button(second, "Bắt đầu").click();
	await play(second, 7);
	await second.getByText("Hoàn thành bài 07").waitFor();
	await second.getByText(/Chưa đồng bộ/).waitFor();
	await second.context().setOffline(false);
	await synced(second);
	await page.reload();
	await synced(page);
	await page.getByText("Hoàn thành bài 07").waitFor();
	for (const name of ["Bài tập 2", "Bài tập 1", "Tìm hiểu", "Tìm hiểu"]) {
		await page.keyboard.press("ArrowLeft");
		await atStep(name);
	}
	await button(page, "Hướng dẫn").click();
	await page.getByRole("dialog").waitFor();
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Escape");
	await page.getByRole("dialog").waitFor({ state: "hidden" });
	await atStep("Tìm hiểu");
	for (const name of ["Bài tập 1", "Bài tập 2", "Kết quả"]) {
		await page.keyboard.press("ArrowRight");
		await atStep(name);
	}
	await page.locator(".steps button", { hasText: "Tìm hiểu" }).click();
	await atStep("Tìm hiểu");
	// Reviewing must not reset saved progress.
	await page.reload();
	await synced(page);
	await page.getByText("Hoàn thành bài 07").waitFor();
	await button(page, "Học lại").click();
	await button(page, "Vào bài tập").click();
	await synced(page);
	const history = button(page, "Lịch sử bài này · Đã đạt");
	if ((await history.getAttribute("aria-expanded")) === "false")
		await history.click();
	await page.locator(".history .row").first().waitFor();
	assert.equal(await page.locator(".history .row").count(), 2);
	await page.goto("/learn/113");
	await page.locator(".study-score svg").waitFor();
	await capture("cinematic");
	await page.keyboard.press("ArrowRight");
	await page.locator(".drill .study-score svg").waitFor();
	await synced(page);
	await capture("arpeggio");
	await page.goto("/learn/168");
	await page.locator(".study-score svg").waitFor();
	await page.goto("/library");
	const urls = await page
		.locator(".pieces a[href^='/practice/']")
		.evaluateAll((links) => links.map((l) => l.getAttribute("href")));
	assert.equal(urls.length, 61);
	await page
		.locator("article")
		.filter({ hasText: "Vệt sao" })
		.getByRole("button", { name: "Chọn làm mục tiêu" })
		.click();
	await page.getByRole("combobox", { name: "Kết thúc đoạn khó" }).click();
	await page.getByRole("option", { name: "Ô 3", exact: true }).click();
	await button(page, "Lưu mục tiêu").click();
	await page.waitForURL("**/tutor");
	await page.getByRole("link", { name: /Mục tiêu · Vệt sao/ }).waitFor();
	await page.locator('a[href="/practice/vet-sao?a=1&b=3"]').click();
	await page.getByText(/Ô 1 \/ 3/).waitFor();
	for (const url of urls) {
		if (!url) throw Error();
		await page.goto(url);
		await page.locator(".score-strip svg").waitFor();
		assert.ok(await page.locator(".score-strip").isVisible(), url);
	}
	console.log("OK · 61 khuông, Switch, bài 113, 168 và mục tiêu");
	await page.addInitScript(() => {
		const port = {
			id: "virtual",
			name: "Yamaha mô phỏng",
			state: "connected",
			onmidimessage: null as null | ((e: { data: number[] }) => void),
			close: async () => {},
		};
		Object.defineProperty(navigator, "requestMIDIAccess", {
			value: async () => ({ inputs: new Map([["virtual", port]]) }),
		});
		Object.assign(window, {
			pressGuide: (key: number) => {
				for (const status of [144, 128])
					port.onmidimessage?.({ data: [status, key, 88] });
			},
		});
		const original = OscillatorNode.prototype.start;
		let count = 0;
		OscillatorNode.prototype.start = function (when = 0) {
			original.call(this, when);
			const key = [48, 55, 64, 67, 52, 55, 62, 60][count++ - 4];
			if (key)
				for (const [status, delay] of [
					[144, 0],
					[128, 200],
				])
					setTimeout(
						() => port.onmidimessage?.({ data: [status, key, 80] }),
						(when - this.context.currentTime) * 1000 + delay,
					);
		};
	});
	await page.goto("/learn/24");
	await synced(page);
	await button(page, "Vào bài tập").click();
	await synced(page);
	await button(page, "Bắt đầu").click();
	for (const n of [0, 4, 9, 11, 2, 4, 8, 7]) await play(page, n);
	await page.getByText(/Chơi liền tám phách/).waitFor();
	await synced(page);
	await capture("finale");
	await button(page, "Kết nối đàn").click();
	await page.getByRole("combobox", { name: "Cổng đàn" }).waitFor();
	await button(page, "Bắt đầu").click();
	await page.getByText("Hoàn thành bài 24").waitFor({ timeout: 17000 });
	await synced(page);
	await page.getByText(/8 đúng · 0 lỗi · Ẩn gợi ý · 60 BPM/).waitFor();
	await page.getByRole("link", { name: "Thư viện", exact: true }).click();
	for (const title of ["Hot Cross Buns", "Twinkle"]) {
		await page
			.locator("article", { hasText: title })
			.first()
			.getByRole("link", { name: /Mở phòng luyện|Tập tiếp/ })
			.click();
		await page.getByRole("heading", { name: "Yamaha mô phỏng" }).waitFor();
		assert.equal(await button(page, "Kết nối đàn").count(), 0);
		await page.getByText("Chưa nhấn phím").waitFor();
		await page.evaluate(() => Reflect.get(window, "pressGuide")(60));
		await page.getByText("Đã nhả phím", { exact: true }).waitFor();
		await page.getByRole("link", { name: "Thư viện", exact: true }).click();
		await page.getByRole("heading", { name: "Thư viện nhạc" }).waitFor();
	}
	const midiPermission = async (state: string) =>
		page.addInitScript((state) => {
			const query = navigator.permissions.query.bind(navigator.permissions);
			navigator.permissions.query = async (d) =>
				(d.name as string) === "midi"
					? ({ state } as PermissionStatus)
					: query(d);
		}, state);
	await page.goto("/practice/binh-minh");
	await button(page, "Kết nối đàn").waitFor();
	await midiPermission("granted");
	await page.reload();
	await page.getByRole("heading", { name: "Yamaha mô phỏng" }).waitFor();
	await page.evaluate(() => Reflect.get(window, "pressGuide")(60));
	await page.getByText("Đã nhả phím", { exact: true }).waitFor();
	await midiPermission("prompt");
	await page.reload();
	await page.locator(".score-strip svg").waitFor();
	await page.waitForTimeout(300);
	assert.equal(await button(page, "Kết nối đàn").count(), 1);
	console.log("OK · MIDI giữ kết nối khi chuyển bài và tải lại trang");

	function savedSteps() {
		const db = new DatabaseSync(env.DATABASE_PATH, { readOnly: true });
		try {
			return db.prepare("select count(*) as n from learning_events").get()?.n;
		} finally {
			db.close();
		}
	}
	for (const [id, patterns] of [
		[
			"05",
			[
				[61, 63],
				[49, 51],
			],
		],
		[
			"06",
			[
				[66, 68, 70],
				[58, 56, 54],
			],
		],
	] as const) {
		await page.goto(`/learn/${id}`);
		await synced(page);
		await button(page, "Vào bài tập").click();
		await synced(page);
		if (id === "06") {
			await button(page, "Kết nối đàn").click();
			await page.getByRole("combobox", { name: "Cổng đàn" }).waitFor();
		}
		for (const [i, pattern] of patterns.entries()) {
			const prior = savedSteps();
			await button(page, "Hướng dẫn").click();
			const dialog = page.getByRole("dialog");
			await button(page, "Tiếp theo").click();
			await button(page, "Chơi thử").click();
			await dialog.getByText(/Dùng ngón trỏ tay/).waitFor();
			if (!i) await capture(`guide-${id}`);
			const playKey = async (pitch: number, inDialog: boolean) => {
				if (id === "06")
					return page.evaluate(
						(key) => Reflect.get(window, "pressGuide")(key),
						pitch,
					);
				const keys = (inDialog ? dialog : page.locator(".drill")).locator(
					".keys",
				);
				const box = await keys.boundingBox();
				assert.ok(box);
				await keys.click({
					position: {
						x:
							(box.width *
								({ 49: 1, 51: 2, 61: 8, 63: 9 } as Record<number, number>)[
									pitch
								]) /
							15,
						y: box.height * 0.3,
					},
				});
			};
			await playKey(pattern[0] + (i ? 12 : -12), true);
			await dialog.getByText(/nhầm cụm/).waitFor();
			for (const pitch of pattern) await playKey(pitch, true);
			await dialog.getByText(/đã chơi đúng cả cụm/i).waitFor();
			await button(page, "Về bài học").click();
			await dialog.waitFor({ state: "hidden" });
			assert.deepEqual(savedSteps(), prior);
			if (i)
				assert.equal(
					await page.getByRole("switch", { name: "Chỉ phím" }).count(),
					0,
				);
			await button(page, "Bắt đầu").click();
			for (const pitch of pattern) await playKey(pitch, false);
			await page
				.getByText(i ? `Hoàn thành bài ${id}` : /ngay bên trái|cụm ba kế bên/)
				.first()
				.waitFor();
			await synced(page);
		}
	}
	console.log(
		"OK · Hướng dẫn 05 cảm ứng và 06 MIDI mô phỏng · không ghi lượt thử",
	);
	assert.deepEqual(errors, []);
	console.log("OK · Bài 01, 07, 24 · Chrome → WebKit · ngoại tuyến và học lại");

	// Allow all writes to finish, then restore into a separate, unused database.
	await page.close();
	await second.close();
	const running = server as ReturnType<typeof spawn> | undefined;
	assert.ok(running?.pid);
	const stopped = once(running, "exit");
	process.kill(-running.pid, "SIGTERM");
	await stopped;
	server = undefined;
	const archive = join(cwd, "snapshot");
	const key = join(cwd, "recovery.key");
	writeFileSync(key, randomBytes(32).toString("hex"), { mode: 0o600 });
	for (const operation of ["backup", "restore"]) {
		if (operation === "restore") env.DATABASE_PATH = join(cwd, "restored.db");
		execFileSync("node", ["scripts/recovery.mts", operation, archive], {
			cwd,
			env: { ...env, BACKUP_KEY_FILE: key },
			stdio: "inherit",
		});
	}
	const { counts } = JSON.parse(
		readFileSync(join(archive, "manifest.json"), "utf8"),
	);
	assert.equal(counts.arrangements, 1);
	assert.ok(counts.attempts > 0 && counts.learning_events > 0);
	console.log(
		"Snapshot",
		counts.arrangements,
		counts.attempts,
		counts.learning_events,
	);
	await startServer();
	const restored = await browser.newPage({ baseURL });
	await login(restored);
	await restored.goto(savedMusic.url);
	await restored.locator(".score-strip svg").waitFor();
	const response = await restored.request.get(savedMusic.original);
	assert.deepEqual(await response.body(), savedMusic.bytes);
	await button(restored, "Tùy chỉnh").click();
	assert.match(
		await restored.getByRole("combobox", { name: "Đến ô B" }).innerText(),
		/Ô 1/,
	);
	await restored.goto("/tutor");
	await restored.getByRole("link", { name: /Mục tiêu · Vệt sao/ }).waitFor();
	console.log("OK · Đăng nhập lại, tệp gốc, đoạn A–B và mục tiêu sau phục hồi");
} finally {
	for (const browser of browsers) await browser.close();
	if (server?.pid && server.exitCode === null)
		process.kill(-server.pid, "SIGTERM");
	rmSync(cwd, { recursive: true, force: true });
}
