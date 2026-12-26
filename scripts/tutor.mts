import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import type { Page } from "playwright";
export async function testTutor(
	page: Page,
	capture: (name: string) => Promise<void>,
) {
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const choice = async (name: string, option: string) => {
		await page.getByRole("combobox", { name }).click();
		await page.getByRole("option", { name: option }).click();
	};
	const loaded = page.waitForRequest("**/api/tutor/plan");
	await page.getByRole("link", { name: "Gia sư", exact: true }).click();
	await page.getByRole("heading", { name: "Buổi tập hôm nay" }).waitFor();
	const scope = (await loaded).headers()["x-practice-scope"];
	const headers = {
		"x-practice-scope": scope,
		origin: new URL(page.url()).origin,
	};
	const bad = await page.request.post("/api/tutor/chat", {
		headers,
		data: { consent: false, question: "test" },
	});
	assert.equal(bad.status(), 400);
	const forbidden = await page.request.post("/api/tutor/live-token", {
		headers: { ...headers, origin: "https://example.org" },
		data: { consent: true },
	});
	assert.equal(forbidden.status(), 403);
	await capture("tutor");
	await choice("Thời lượng", "15 phút");
	await page.getByText(/0 \/ 5 mục hoàn thành · 15 phút/).waitFor();
	await choice("Kỹ năng trọng tâm", "04 · Nhớ số ngón");
	await page.locator("li h2").getByText("Nhớ số ngón").waitFor();
	await button("Đã xong").first().click();
	await button("Mở lại").waitFor();
	await button("Bỏ qua").first().click();
	await page.getByText("Đã bỏ qua").waitFor();
	await page.reload();
	await page.getByText(/1 \/ 5 mục hoàn thành · 15 phút/).waitFor();
	assert.ok(!(await page.content()).includes("test-only-fake-key"));
	await page.route("**/api/tutor/chat", (route) =>
		route.fulfill({ status: 429, json: { error: "Đã hết hạn mức thử." } }),
	);
	await page.getByRole("tab", { name: "Chat" }).click();
	await page.fill("#question", "Tập thế nào?");
	assert.ok(await button("Hỏi Gemini").isDisabled());
	await page.locator("#chat-consent").click();
	await button("Hỏi Gemini").click();
	await page.getByText("Đã hết hạn mức thử.").waitFor();
	await page.route("**/api/tutor/live-token", (route) =>
		route.fulfill({
			json: {
				token: "auth_tokens/fake",
				seconds: 60,
				model: "gemini-test-live",
			},
		}),
	);
	let packets = 0;
	let disconnect = () => {};
	await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (ws) => {
		disconnect = () => ws.close();
		ws.onMessage((msg) => {
			const m = JSON.parse(String(msg));
			if (m.setup) ws.send(JSON.stringify({ setupComplete: {} }));
			if (m.realtimeInput) packets++;
		});
	});
	await page.evaluate(() => {
		Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
			configurable: true,
			value: async () => {
				throw new DOMException("denied", "NotAllowedError");
			},
		});
	});
	await page.getByRole("tab", { name: "Live" }).click();
	await page.locator("#live-consent").click();
	await button("Bật mic và bắt đầu Live").click();
	await page.getByText(/chưa cho phép dùng mic/).waitFor();
	await page.evaluate(() => {
		Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
			configurable: true,
			value: async () => {
				const ctx = new AudioContext({ sampleRate: 16000 });
				const dest = ctx.createMediaStreamDestination();
				const source = ctx.createConstantSource();
				source.connect(dest);
				source.start();
				const stream = dest.stream;
				Object.assign(window, { testStream: stream });
				return stream;
			},
		});
	});
	await button("Bật mic và bắt đầu Live").click();
	await page.getByText(/Đang thu âm/).waitFor();
	await page.waitForTimeout(400);
	assert.ok(packets > 0);
	await button("Tắt mic").click();
	await page.waitForTimeout(100);
	const sent = packets;
	await page.waitForTimeout(200);
	assert.equal(sent, packets);
	assert.equal(
		await page.evaluate(
			() =>
				(
					window as unknown as { testStream: MediaStream }
				).testStream.getTracks()[0].readyState,
		),
		"ended",
	);
	await button("Bật mic và bắt đầu Live").click();
	await page.getByText(/Đang thu âm/).waitFor();
	disconnect();
	await page.getByText(/Live đã ngắt/).waitFor();
	for (let i = 0; i < 2; i++) {
		const res = await page.request.post("/api/attempts", {
			headers,
			data: {
				clientId: randomUUID(),
				arrangement: "binh-minh",
				version: 1,
				source: "touch",
				settings: {
					mode: "tempo",
					hand: "P",
					names: "vi",
					a: 1,
					b: 4,
					bpm: 60,
					loop: false,
					staff: true,
					fall: true,
					fingers: true,
					accompany: true,
					scale: 100,
				},
				result: {
					hits: 13,
					misses: 0,
					extras: 0,
					accuracy: 100,
					early: 0,
					late: 0,
					timing: 0,
					release: null,
					worst: null,
				},
			},
		});
		assert.equal(res.status(), 200);
	}
	await page.reload();
	await page.getByText(/1 \/ 5 mục hoàn thành · 15 phút/).waitFor();
	await page
		.locator("li")
		.filter({ hasText: "Thử tăng lên 65 BPM" })
		.getByRole("link")
		.click();
	await page.getByRole("slider", { name: "Tốc độ luyện" }).waitFor();
	await page
		.locator(".cue")
		.getByText(/65 BPM/)
		.waitFor();
	await button("Lệnh gia sư").click();
	await page.fill("#command", "lặp ô 999");
	await page.getByText(/Lệnh chưa hợp lệ/).waitFor();
	await page.fill("#command", "lặp ô 2");
	await button("Lặp ô 2–2").click();
	await page.getByText(/Lặp 2–2/).waitFor();
	await page.goto("/");
	await page.getByText("Đã đồng bộ", { exact: true }).waitFor();
	console.log("OK · Gia sư, lưu kế hoạch, mic và Gemini mô phỏng");
}
