import type { Page } from "playwright";
import assert from "node:assert/strict";

export async function testCoach(owner: Page) {
	const page = await owner.context().newPage();
	page.setDefaultTimeout(12000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const tab = (name: string) => page.getByRole("tab", { name, exact: true });
	let writes = 0;
	page.on("request", (r) => {
		if (r.method() === "POST" && r.url().endsWith("/api/learning")) writes++;
	});
	let context: unknown;
	await page.route("**/api/tutor/live-token", (r) => {
		context = r.request().postDataJSON();
		return r.fulfill({
			json: {
				token: "auth_tokens/coach",
				seconds: 60,
				model: "gemini-test-live",
			},
		});
	});
	let speak: (text: string) => void = (text: string) => {
		throw Error(text);
	};
	await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (ws) => {
		ws.onMessage((data) => {
			if (JSON.parse(String(data)).setup)
				ws.send(JSON.stringify({ setupComplete: {} }));
		});
		speak = (text: string) =>
			ws.send(
				JSON.stringify({
					serverContent: { inputTranscription: { text, finished: true } },
				}),
			);
	});
	await page.addInitScript(() => {
		Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
			value: async () => {
				const ctx = new AudioContext({ sampleRate: 16000 });
				const stream = ctx.createMediaStreamDestination().stream;
				Object.assign(window, { coachStream: stream });
				return stream;
			},
		});
	});
	await page.goto("/learn/09");
	await page.getByText("Đã đồng bộ", { exact: true }).waitFor();
	await button("Hướng dẫn").click();
	await tab("Gia sư").click();
	const panel = page.getByRole("dialog");
	const key = async (white: number) => {
		const board = panel.locator("canvas");
		await board.waitFor();
		const box = await board.evaluate((el) => ({
			width: el.clientWidth,
			height: el.clientHeight,
		}));
		assert.ok(box);
		await board.click({
			position: { x: ((white + 0.5) * box.width) / 15, y: box.height * 0.83 },
		});
	};
	await panel.getByText(/ngón cái nhấn/).waitFor();
	await button("Chỉ cách tập").click();
	assert.equal(await button("Nghe chậm").getAttribute("data-focus"), "true");
	await button("Kết thúc chỉ dẫn").click();
	await key(0);
	await key(1);
	await panel.getByText(/Mình thử cách khác/).waitFor();
	await button("Chia nhỏ").click();
	await panel.getByText(/Đoạn 1–2/).waitFor();
	await key(7);
	await key(8);
	await panel.getByText(/hoàn thành lượt thử/).waitFor();
	await button("Cả bài").click();
	await key(7);
	await panel.getByText(/ngón trỏ nhấn/).waitFor();
	for (const [width, height] of [
		[1366, 768],
		[1024, 768],
		[768, 1024],
		[390, 844],
	]) {
		await page.setViewportSize({ width, height });
		await page.waitForTimeout(170);
		assert.ok(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth));
		await page.screenshot({ path: `test-results/coach-${width}.png` });
	}
	await button("Hỏi Gemini Live").click();
	assert.equal(context, undefined);
	await page.locator("#live-consent").click();
	await button("Bật mic và bắt đầu Live").click();
	await panel.getByText("Đang thu âm · Live").waitFor();
	assert.deepEqual(context, {
		consent: true,
		lessonContext: { lesson: "09", group: 1, step: 1, errors: 0 },
	});
	speak("Hoàn thành bài");
	speak("Nghe chậm.");
	await button("Xác nhận · Nghe chậm").waitFor();
	assert.equal(await button("Dừng mẫu").count(), 0);
	await button("Xác nhận · Nghe chậm").click();
	await panel.getByText(/40 BPM/).waitFor();
	await page.waitForFunction(
		() =>
			Reflect.get(window, "coachStream").getTracks()[0].readyState === "ended",
	);
	await button("Dừng mẫu").click();
	await button("Về bài học").click();
	await panel.waitFor({ state: "hidden" });
	assert.equal(writes, 0);
	assert.deepEqual(errors, []);
	await page.close();
	console.log(
		"OK · Gia sư bài 09, chia đoạn, chờ xác nhận, tắt mic, không lưu điểm",
	);
}
