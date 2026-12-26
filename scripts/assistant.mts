import assert from "node:assert/strict";
import type { Page } from "playwright";
export async function testAssistant(owner: Page) {
	const page = await owner.context().newPage();
	page.setDefaultTimeout(15000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const panel = page.getByRole("region", { name: "Trợ lý AI" });
	let request: unknown;
	await page.route("**/api/tutor/live-token", (r) => {
		request = r.request().postDataJSON();
		return r.fulfill({
			json: { token: "auth_tokens/helper", seconds: 120, model: "gemini-test" },
		});
	});
	let send: (data: unknown) => void = () => {};
	let sockets = 0;
	let spoken = 0;
	const replies = new Map<string, { ok: boolean; message: string }>();
	await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (ws) => {
		sockets++;
		ws.onMessage((data) => {
			const message = JSON.parse(String(data));
			if (message.setup) ws.send(JSON.stringify({ setupComplete: {} }));
			if (message.realtimeInput?.text) spoken++;
			for (const r of message.toolResponse?.functionResponses ?? [])
				replies.set(r.id, r.response);
		});
		send = (data) => ws.send(JSON.stringify(data));
	});
	let calls = 0;
	const call = async (name: string, args: unknown = {}) => {
		const id = `call-${calls++}`;
		send({ toolCall: { functionCalls: [{ id, name, args }] } });
		for (let i = 0; i < 100 && !replies.has(id); i++)
			await page.waitForTimeout(100);
		const response = replies.get(id);
		assert.ok(response, `Không có phản hồi ${name}`);
		return response;
	};
	await page.addInitScript(() => {
		Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
			value: async () => {
				const ctx = new AudioContext({ sampleRate: 16000 });
				const stream = ctx.createMediaStreamDestination().stream;
				Object.assign(window, { helperStream: stream });
				return stream;
			},
		});
	});
	const capture = async (name: string) => {
		for (const [width, height] of [
			[1366, 768],
			[1024, 768],
			[768, 1024],
			[390, 844],
		]) {
			await page.setViewportSize({ width, height });
			await page.waitForTimeout(150);
			assert.ok(
				await page.evaluate(
					() => document.documentElement.scrollWidth <= innerWidth,
				),
			);
			await page.screenshot({ path: `test-results/${name}-${width}.png` });
		}
		await page.setViewportSize({ width: 1366, height: 768 });
	};
	await page.goto("/practice/binh-minh");
	await page.locator(".score-strip svg").waitFor();
	await capture("assistant-closed");
	await button("Hỏi AI").click();
	await panel.getByText("Đang thu âm · Live").waitFor();
	assert.deepEqual(request, { consent: true, assistant: true });
	assert.equal(spoken, 0, "Trợ lý phải chờ người học hỏi");
	assert.equal(await panel.getByRole("switch").count(), 0);
	const sheet = await call("look_at_screen");
	assert.match(sheet.message, /Bình minh/);
	assert.match(sheet.message, /Ô 1 \(4\/4\)\. Tay phải: @1 C4 dài 1 ngón 1/);
	assert.doesNotMatch(sheet.message, /Tắt mic|Thu gọn trợ lý/);
	const find = (text: string, name: string) => {
		const id = new RegExp(`^(\\d+)\\. ${name}$`, "m").exec(text)?.[1];
		assert.ok(id, `Không thấy nút ${name}`);
		return Number(id);
	};
	const settings = find(sheet.message, "Tùy chỉnh");
	assert.equal((await call("point_at", { id: settings })).ok, true);
	const marked = page.locator("[data-ai-focus]");
	assert.equal(await marked.count(), 1);
	assert.match(await marked.innerText(), /Tùy chỉnh/);
	assert.equal((await call("point_at", { id: 999 })).ok, false);
	assert.equal((await call("click", { id: settings })).ok, false);
	await button("Bắt đầu").click();
	const board = page.locator(".keys canvas, canvas.keys").first();
	const box = await board.boundingBox();
	assert.ok(box);
	// Rê is wrong while the piece waits for Đô.
	await board.click({
		position: { x: (8.5 * box.width) / 15, y: box.height * 0.83 },
	});
	await page.waitForTimeout(800);
	await panel.getByText("Đang thu âm · Live").waitFor();
	const stuck = await call("look_at_screen");
	assert.match(stuck.message, /đang chờ ở ô 1, vị trí 1: tay phải C4 ngón 1/);
	assert.match(stuck.message, /vừa bấm nhầm D4/);
	assert.match(stuck.message, /Ứng dụng đang báo: Chưa đúng/);
	await button("Tạm dừng").click();
	send({
		serverContent: {
			outputTranscription: { text: "Bấm Tùy chỉnh đang sáng nhé." },
		},
	});
	await panel.getByText(/Bấm Tùy chỉnh/).waitFor();
	await capture("assistant-open");
	await button("Thu gọn trợ lý").click();
	await page.getByRole("link", { name: "Kế hoạch hôm nay" }).click();
	await page.getByRole("heading", { name: "Buổi tập hôm nay" }).waitFor();
	await button("Live đang mở").waitFor();
	assert.equal((await call("point_at", { id: settings })).ok, false);
	const plan = await call("look_at_screen");
	assert.match(plan.message, /Chọn thời lượng và kỹ năng/);
	assert.equal(sockets, 1);
	await button("Live đang mở").click();
	await panel.getByRole("button", { name: "Tắt mic" }).click();
	await page.waitForFunction(
		() =>
			Reflect.get(window, "helperStream").getTracks()[0].readyState === "ended",
	);
	assert.equal(await marked.count(), 0);
	assert.deepEqual(errors, []);
	await page.close();
	console.log("OK · Trợ lý nổi đọc khuông, chỉ nút, giữ phiên khi đổi trang");
}
