import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
process.loadEnvFile(".env.local");
const touch = process.env.PRACTICE_BROWSER === "webkit";
const browser = touch
	? await webkit.launch()
	: await chromium.launch({
			channel: process.env.CHROME_CHANNEL || "chrome",
			args: ["--mute-audio"],
		});
try {
	const page = await browser.newPage({
		hasTouch: touch,
		baseURL: "http://localhost:3100",
	});
	page.setDefaultTimeout(10000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	assert.equal((await page.request.get("/api/attempts")).status(), 401);
	await page.addInitScript(() => {
		const port = {
			id: "virtual",
			name: "Yamaha mô phỏng",
			state: "connected",
			onmidimessage: null as null | ((event: { data: number[] }) => void),
			close: async () => {},
		};
		const midi = {
			inputs: new Map([["virtual", port]]),
			onstatechange: () => {},
		};
		Object.defineProperty(navigator, "requestMIDIAccess", {
			value: async () => midi,
		});
		Object.assign(window, {
			press: (note: number) => {
				if (note <= 0) {
					port.state = note === 0 ? "disconnected" : "connected";
					midi.onstatechange();
					return;
				}
				for (const status of [144, 128])
					port.onmidimessage?.({ data: [status, note, 90] });
			},
		});
	});
	await page.route("**/api/library", (route) => route.fulfill({ status: 204 }));
	await page.goto("/login");
	await page.locator('button[type="submit"]:enabled').waitFor();
	await page.fill(
		"#email",
		(process.env.ALLOWED_EMAIL ?? "").split(",")[0].trim(),
	);
	await page.fill("#password", process.env.LOCAL_PASSWORD ?? "");
	await page.getByRole("button", { name: "Đăng nhập" }).click();
	await page.waitForURL("http://localhost:3100/");
	await page.getByRole("link", { name: "Phòng đàn", exact: true }).click();
	await page.waitForURL("**/setup");
	await page.getByRole("tab", { name: "Luyện tập" }).click();
	await page.locator(".score-strip svg").waitFor();
	mkdirSync("test-results", { recursive: true });
	for (const [width, height] of [
		[1366, 768],
		[1024, 768],
		[768, 1024],
		[390, 844],
	]) {
		await page.setViewportSize({ width, height });
		await page.waitForTimeout(250);
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
		const c = await page.locator(".keys").boundingBox(),
			bar = await page.locator(".roll>div").first().boundingBox();
		assert.ok(
			c && bar && Math.abs(bar.x + bar.width / 2 - (c.x + c.width / 2)) < 1,
		);
		await page.screenshot({
			path: `test-results/${touch ? "webkit-" : ""}practice-${width}.png`,
			fullPage: true,
		});
	}

	await page.locator(".score-strip svg").waitFor();
	assert.equal((await page.request.get("/api/attempts")).status(), 200);
	await page.setViewportSize({ width: 1024, height: 768 });
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const choose = async (name: string, value: string) => {
		await page.getByRole("combobox", { name }).click();
		await page.getByRole("option", { name: value, exact: true }).click();
	};
	const press = (n: number) =>
		page.evaluate(
			(key) =>
				(window as unknown as Window & { press: (n: number) => void }).press(
					key,
				),
			n,
		);
	const saved: { source: string; result: { accuracy: number } }[] = [];
	let offline = true;
	await page.route("**/api/attempts", async (route) => {
		if (route.request().method() === "GET")
			return route.fulfill({ json: saved });
		if (offline) return route.abort();
		const item = route.request().postDataJSON();
		saved.push(item);
		return route.fulfill({ json: item });
	});
	await button("Bắt đầu").click();
	const board = await page.locator(".keys").boundingBox();
	assert.ok(board);
	const x = board.x + board.width / 2,
		y = board.y + board.height * 0.85;
	if (touch) await page.touchscreen.tap(x, y);
	else await page.mouse.click(x, y);
	await page.getByText(/P · Rê/).waitFor();
	await button("Về đầu đoạn").click();
	await choose("Chọn tay", "Hai tay");
	assert.equal(await page.locator(".roll>div").count(), 18);
	await choose("Chọn tay", "Tay phải");
	await button("Kết nối đàn").click();
	await page.getByText("Yamaha mô phỏng", { exact: true }).waitFor();
	await button("Tùy chỉnh").click();
	await choose("Đến ô B", "Ô 1");
	await button("Đóng").click();
	await button("Bắt đầu").click();
	await press(60);
	await page.getByText(/P · Rê/).waitFor();
	const second = await page
		.locator(".playhead")
		.evaluate((e) => e.getBoundingClientRect().left);
	await press(0);
	await page.getByText(/Nguồn phím đã đổi/).waitFor();
	assert.equal(saved.length, 0);
	await press(-1);
	await button("Tiếp tục nhận phím").click();
	await button("Tiếp tục").click();
	await press(62);
	await press(64);
	await page.getByText(/100% chính xác/).waitFor();
	await page.getByText(/Chờ đồng bộ/).waitFor();
	offline = false;
	await page.evaluate(() => window.dispatchEvent(new Event("online")));
	await page.getByText("Đã lưu").waitFor();
	assert.equal(saved.length, 1);
	assert.equal(saved[0].source, "midi");
	assert.equal(saved[0].result.accuracy, 100);
	await choose("Chế độ luyện", "Chờ nốt theo nhịp");
	const bar = () =>
		page.locator(".playhead").evaluate((e) => e.getBoundingClientRect().left);
	await button("Bắt đầu").click();
	const first = await bar();
	await page.waitForTimeout(300);
	assert.equal(await bar(), first);
	await press(60);
	await page.waitForTimeout(250);
	const moving = await bar();
	assert.ok(moving > first && moving < second, "Vạch phải chạy, không nhảy");
	await press(62);
	await page.getByText(/Hơi sớm/).waitFor();
	await page.waitForTimeout(900);
	const held = await bar();
	assert.ok(Math.abs(held - second) < 1, "Vạch phải dừng tại nốt kế tiếp");
	await page.waitForTimeout(300);
	assert.equal(await bar(), held);
	await page.screenshot({
		path: `test-results/${touch ? "webkit-" : ""}practice-flow.png`,
	});
	await press(62);
	await page.waitForTimeout(1000);
	await press(64);
	await page.getByText(/100% chính xác/).waitFor();
	await page.getByText("Đã lưu").waitFor();
	assert.equal(saved.length, 2);
	await choose("Chế độ luyện", "Nghe mẫu");
	const line = page.locator(".playhead");
	const left = () => line.evaluate((e) => e.getBoundingClientRect().left);
	const before = await left();
	await button("Bắt đầu").click();
	await page.waitForTimeout(420);
	await button("Tạm dừng").click();
	const paused = await left();
	const distance = await page
		.locator(".roll>div")
		.nth(1)
		.evaluate((e) => parseFloat((e as HTMLElement).style.bottom) * 29);
	const skew = Math.abs(
		distance - (750 * (second - paused)) / (second - before),
	);
	console.log(
		"Chênh lệch quy đổi giữa khuông và nốt rơi tại điểm dừng (ms)",
		skew,
	);
	assert.ok(skew < 16.67);
	assert.ok(paused > before);
	await page.waitForTimeout(160);
	assert.equal(await left(), paused);
	await button("Tiếp tục").click();
	const frames = await page.evaluate(async () => {
		const roll = document.querySelector(".roll");
		if (!roll || !document.querySelector(".score-strip svg"))
			throw Error("Cần cả hai lớp");
		const changes: number[] = [];
		let previous = "";
		const start = performance.now();
		while (performance.now() - start < 3500) {
			const now = await new Promise<number>((r) => requestAnimationFrame(r));
			const current = roll.querySelector<HTMLElement>(
				'div[style*="visibility: visible"]',
			)?.style.bottom;
			if (current && previous !== current) {
				changes.push(now);
				previous = current;
			}
		}
		return changes;
	});
	assert.ok(frames.length > 1);
	const gaps = frames
		.slice(1)
		.map((n, i) => n - frames[i])
		.sort((a, b) => a - b);
	console.log(
		"Mô phỏng hai lớp · lần cập nhật/giây",
		(
			((frames.length - 1) * 1000) /
			(frames[frames.length - 1] - frames[0])
		).toFixed(1),
		"· P95 giữa hai cập nhật (ms)",
		gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
	);
	await button("Chơi lại").waitFor();
	assert.equal(saved.length, 2);
	for (const mode of ["Theo nhịp", "Biểu diễn"]) {
		await choose("Chế độ luyện", mode);
		await button("Bắt đầu").click();
		assert.equal(
			await page.locator(".roll").count(),
			mode === "Biểu diễn" ? 0 : 1,
		);
		await page.getByText(/0% chính xác/).waitFor();
		await button("Tập lại ô 1").click();
	}
	await button("Tùy chỉnh").click();
	await page.getByRole("switch", { name: "Lặp đoạn A–B" }).click();
	await button("Đóng").click();
	await button("Bắt đầu").click();
	for (let loop = 0; loop < 2; loop++) {
		for (const n of [60, 62, 64]) await press(n);
		await page.getByText(/P · Đô/).waitFor();
	}
	await button("Tạm dừng").click();
	await page.addInitScript(() => {
		const original = SVGSVGElement.prototype.getBoundingClientRect;
		SVGSVGElement.prototype.getBoundingClientRect = function () {
			return this.closest(".score-strip") ? new DOMRect() : original.call(this);
		};
	});
	await page.reload();
	await page.getByText(/Không thể hiển thị khuông/).waitFor();
	await page.locator(".roll").waitFor();
	await page.getByText(/Lặp 1–1/).waitFor();
	assert.deepEqual(errors, []);
	console.log(
		"OK · năm chế độ, bố cục, MIDI mô phỏng, mất kết nối, đồng bộ và lặp",
	);
} finally {
	await browser.close();
}
