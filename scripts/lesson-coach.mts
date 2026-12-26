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
	let send: (data: unknown) => void = () => {
		throw Error("Live chưa mở");
	};
	const said: string[] = [];
	const replies = new Map<string, { ok: boolean; message: string }>();
	let packets = 0;
	const until = async (check: () => boolean, label: string) => {
		for (let i = 0; i < 150; i++) {
			if (check()) return;
			await page.waitForTimeout(100);
		}
		assert.fail(label);
	};
	const call = (id: string, name: string, args: unknown) =>
		send({ toolCall: { functionCalls: [{ id, name, args }] } });
	const reply = async (id: string) => {
		await until(() => replies.has(id), `Không có phản hồi ${id}`);
		return replies.get(id);
	};
	await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (ws) => {
		ws.onMessage((data) => {
			const message = JSON.parse(String(data));
			if (message.setup) ws.send(JSON.stringify({ setupComplete: {} }));
			if (message.realtimeInput?.text) said.push(message.realtimeInput.text);
			if (message.realtimeInput?.audio) packets++;
			for (const r of message.toolResponse?.functionResponses ?? [])
				replies.set(r.id, r.response);
		});
		send = (data) => ws.send(JSON.stringify(data));
	});
	await page.addInitScript(() => {
		Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
			value: async () => {
				const ctx = new AudioContext({ sampleRate: 16000 });
				const dest = ctx.createMediaStreamDestination();
				const source = ctx.createConstantSource();
				source.connect(dest);
				source.start();
				const stream = dest.stream;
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
	await button("Hướng dẫn cùng Live").click();
	assert.equal(context, undefined);
	await page.locator("#live-consent").click();
	await button("Bật mic và bắt đầu Live").click();
	await panel.getByText("Đang thu âm · Live").waitFor();
	assert.deepEqual(context, {
		consent: true,
		lessonContext: { lesson: "09", group: 1, step: 1, errors: 0 },
	});
	await until(() => said.length === 1, "Live phải mở lời");
	assert.match(said[0], /Người học vừa mở Live/);
	send({ serverContent: { outputTranscription: { text: "Chào bạn." } } });
	await panel.getByText("Gemini: Chào bạn.").waitFor();
	const marked = panel.locator('[data-focus="true"]');
	call("point", "point_at", { target: "slow" });
	assert.equal((await reply("point"))?.ok, true);
	assert.equal(await marked.count(), 1);
	assert.equal(await marked.innerText(), "Nghe chậm");
	call("bad", "click", { selector: "button" });
	assert.equal((await reply("bad"))?.ok, false);
	await until(() => packets > 0, "Phải gửi tiếng mic");
	call("slow", "play_sample", { speed: "slow" });
	await panel.getByText(/40 BPM/).waitFor();
	await panel.getByText(/Không gửi tiếng mic/).waitFor();
	await page.waitForTimeout(150);
	const before = packets;
	await page.waitForTimeout(400);
	assert.equal(packets, before);
	assert.ok(!replies.has("slow"));
	await button("Dừng mẫu").click();
	assert.match((await reply("slow"))?.message ?? "", /dừng sớm/);
	await until(() => packets > before, "Mic phải mở lại sau mẫu");
	call("keys", "point_at", { target: "keys" });
	assert.equal((await reply("keys"))?.ok, true);
	for (const [width, height] of [
		[1366, 768],
		[1024, 768],
		[768, 1024],
		[390, 844],
	]) {
		await page.setViewportSize({ width, height });
		await page.waitForTimeout(170);
		assert.ok(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth));
		await page.screenshot({ path: `test-results/live-${width}.png` });
	}
	await page.setViewportSize({ width: 1366, height: 768 });
	const quietCount = said.length;
	await key(0);
	await until(() => said.length > quietCount, "Phải báo lỗi cho Live");
	assert.match(said.at(-1) ?? "", /Số lỗi: 1/);
	call("split", "propose", { action: "split" });
	await button("Đồng ý · Chia nhỏ").waitFor();
	assert.equal(await panel.getByText(/Đoạn 1–2/).count(), 0);
	await button("Đồng ý · Chia nhỏ").click();
	await panel.getByText(/Đoạn \d–\d/).waitFor();
	await until(
		() => /vừa chia nhỏ/.test(said.at(-1) ?? ""),
		"Phải báo đã chia nhỏ",
	);
	await button("Tắt mic").click();
	await page.waitForFunction(
		() =>
			Reflect.get(window, "coachStream").getTracks()[0].readyState === "ended",
	);
	await button("Về bài học").click();
	await panel.waitFor({ state: "hidden" });
	assert.equal(writes, 0);
	assert.deepEqual(errors, []);
	await page.close();
	console.log(
		"OK · Gia sư bài 09, chia đoạn, Live chỉ nút, phát mẫu, chờ xác nhận, tắt mic, không lưu điểm",
	);
}
