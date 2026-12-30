import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
async function smoke() {
	process.loadEnvFile(".env.local");
	const browser = await chromium.launch({
		channel: process.env.CHROME_CHANNEL || "chrome",
		args: [
			"--mute-audio",
			"--use-fake-device-for-media-stream",
			"--use-fake-ui-for-media-stream",
		],
	});
	try {
		const page = await browser.newPage({ baseURL: "http://localhost:3100" });
		const errors: string[] = [];
		page.on("pageerror", (e) => {
			errors.push(e.message);
		});
		await page.addInitScript(() => {
			const inputs = new Map();
			const soundStats = { notes: 0 };
			Object.assign(window, { soundStats });
			const setWave = OscillatorNode.prototype.setPeriodicWave;
			OscillatorNode.prototype.setPeriodicWave = function (wave) {
				soundStats.notes++;
				setWave.call(this, wave);
			};
			Object.defineProperty(navigator, "requestMIDIAccess", {
				value: async () => {
					const port = {
						id: "a",
						name: "Yamaha (mô phỏng)",
						state: "connected",
						onmidimessage: null as null | ((e: { data: number[] }) => void),
						close: async () => {},
					};
					inputs.set("a", port);
					const other = { ...port, id: "b", name: "Cổng MIDI phụ" };
					inputs.set("b", other);
					const midi = { inputs, onstatechange: () => {} };
					Object.assign(window, {
						send: (data: number[]) => port.onmidimessage?.({ data }),
						plug: (connected: boolean) => {
							port.state = connected ? "connected" : "disconnected";
							other.state = port.state;
							midi.onstatechange();
						},
					});
					return midi;
				},
			});
		});
		page.setDefaultTimeout(12000);
		mkdirSync("test-results", { recursive: true });
		async function capture(name: string) {
			for (const [width, height] of [
				[1366, 768],
				[1024, 768],
				[768, 1024],
				[390, 844],
			]) {
				await page.setViewportSize({ width, height });
				if (name === "setup") {
					const box = await trigger.boundingBox();
					const icon = await trigger.locator("svg").boundingBox();
					assert(box && icon);
					assert(
						Math.abs(icon.y + icon.height / 2 - box.y - box.height / 2) < 1,
					);
					assert(Math.abs(box.x + box.width - icon.x - icon.width - 17) < 1);
				}
				await page.evaluate(() => document.fonts.ready);
				assert(
					await page.evaluate(
						() => document.documentElement.scrollWidth <= innerWidth,
					),
				);
				await page.screenshot({
					path: `test-results/${name}-${width}.png`,
					fullPage: true,
				});
			}
		}
		await page.goto("/setup");
		await page.waitForURL("**/login");
		await page.locator('button[type="submit"]:enabled').waitFor();
		await capture("login");
		assert.equal(
			(await page.request.post("/api/auth/sign-up/email")).status(),
			404,
		);
		await page.fill(
			"#email",
			(process.env.ALLOWED_EMAIL ?? "").split(",")[0].trim(),
		);
		await page.fill("#password", "not-the-local-password");
		await page.getByRole("button", { name: "Đăng nhập" }).click();
		await page.getByRole("alert").waitFor();

		await page.fill(
			"#email",
			(process.env.ALLOWED_EMAIL ?? "").split(",")[0].trim(),
		);
		await page.fill("#password", process.env.LOCAL_PASSWORD ?? "");
		await page.getByRole("button", { name: "Đăng nhập" }).click();
		await page.waitForURL("http://localhost:3100/");
		await page.getByRole("link", { name: "Phòng đàn", exact: true }).click();
		await page.waitForURL("**/setup");
		const free = page.getByRole("tab", { name: "Chơi tự do" });
		const setup = page.getByRole("tab", { name: "Thiết lập" });
		const sound = page.getByRole("switch", { name: "Tiếng web" });
		const start = page.getByRole("button", { name: "Bắt đầu" });
		const resume = page.getByRole("button", { name: "Tiếp tục nhận phím" });
		await free.click();
		await page.getByText("Đàn mô phỏng", { exact: true }).waitFor();
		await capture("play");
		const tones = () =>
			page.evaluate(() => Reflect.get(window, "soundStats").notes);
		assert.equal(await tones(), 0);
		await sound.click();
		await page.getByRole("switch", { name: "Phóng to" }).click();
		const piano = page.locator("canvas");
		await piano.scrollIntoViewIfNeeded();
		const rect = await piano.boundingBox();
		assert(rect);
		await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height * 0.8);
		await page.mouse.down();
		await page
			.locator(".readings")
			.getByText("Đô giữa (C4)", { exact: true })
			.waitFor();
		await page.mouse.up();
		await page.getByText("Đã nhả phím", { exact: true }).waitFor();
		await piano.focus();
		await page.keyboard.down("Space");
		await page
			.locator(".readings")
			.getByText("Đô giữa (C4)", { exact: true })
			.waitFor();
		await page.keyboard.up("Space");
		assert.equal(await tones(), 2);
		await page.getByRole("button", { name: "Tăng tốc độ" }).click();
		const slider = page.getByRole("slider", { name: "Tốc độ nhịp" });
		assert.equal(await slider.getAttribute("aria-valuenow"), "81");
		await slider.press("End");
		await start.click();
		await page.getByText("Đếm vào", { exact: true }).waitFor();
		await page.getByText("Ô nhịp 1", { exact: true }).waitFor();
		const tap = page.getByRole("button", { name: /Gõ theo nhịp/ });
		for (let i = 0; i < 8; i++) {
			await page.waitForFunction(
				(beat) =>
					document.querySelector(".beat[data-current=true]")?.textContent ===
					String(beat),
				1 + (i % 4),
			);
			await tap.click();
		}
		await page.getByText(/Gõ muộn|Gõ sớm|Đúng nhịp/).waitFor();
		await page.getByRole("button", { name: "Tạm dừng" }).click();
		await page.getByRole("button", { name: "Tiếp tục nhịp" }).click();
		await page.getByRole("button", { name: "Về phách đầu" }).click();
		await setup.click();
		await page.getByText("Kết nối đàn", { exact: true }).click();
		const trigger = page.getByRole("combobox", { name: "Cổng MIDI" });
		await trigger.click();
		await page.getByRole("option", { name: "Cổng MIDI phụ" }).click();
		assert.equal(await trigger.innerText(), "Cổng MIDI phụ");
		await trigger.press("ArrowUp");
		await page
			.getByRole("option", { name: "Yamaha (mô phỏng)" })
			.press("Enter");
		assert.equal(await trigger.innerText(), "Yamaha (mô phỏng)");
		await page.evaluate(() => {
			const { send } = window as unknown as { send: (d: number[]) => void };
			for (let i = 0; i < 5; i++) {
				for (const key of [60, 64, 67, 71, 74, 77]) send([144, key, 95]);
				for (const key of [60, 64, 67, 71, 74, 77]) send([128, key, 0]);
				send([176, 64, 127]);
				send([176, 64, 0]);
			}
		});
		await page.getByText(/30 \/ 30/).waitFor();
		await page.getByText(/cùng lúc · 5/).waitFor();
		await page.getByText(/pedal phải · 5/).waitFor();
		for (const [width, height] of [
			[1366, 768],
			[1024, 768],
			[768, 1024],
			[390, 844],
		]) {
			await page.setViewportSize({ width, height });
			await page.getByRole("button", { name: "Đặt lại" }).click();
			await page.evaluate(async () => {
				const send = Reflect.get(window, "send");
				for (let i = 0; i < 40; i++) {
					send([i % 2 ? 128 : 144, 60, 75]);
					await new Promise(requestAnimationFrame);
					await new Promise(requestAnimationFrame);
				}
			});
			await page.getByText(/40 mẫu/).waitFor();
			console.log(
				"MIDI mô phỏng",
				width,
				height,
				await page.getByText(/40 mẫu/).innerText(),
			);
		}
		assert.equal(await tones(), 2);

		await page.getByText("Thử micro", { exact: true }).click();
		await page.getByText("Dừng thử", { exact: true }).click();
		await capture("setup");
		await free.click();
		assert.equal(await sound.getAttribute("aria-checked"), "false");
		await page.evaluate(() => {
			const send = Reflect.get(window, "send");
			send([144, 60, 80]);
			send([176, 64, 127]);
			send([128, 60, 0]);
		});
		await page.getByText(/Đang ngân · Đô giữa/).waitFor();
		assert.equal(await tones(), 2);
		await page.getByText("Chưa hiệu chỉnh").waitFor();
		await capture("sustain");
		await page.evaluate(() => Reflect.get(window, "send")([176, 64, 0]));
		await page.getByText(/Đang ngân/).waitFor({ state: "hidden" });
		await sound.click();
		await page.evaluate(() => {
			const send = Reflect.get(window, "send");
			send([144, 60, 90]);
			send([144, 60, 0]);
		});
		await page.getByText("Lực phím 90 / 127").waitFor();
		assert.equal(await tones(), 3);
		await start.click();
		await page.getByText("Đếm vào", { exact: true }).waitFor();
		await page.evaluate(() => {
			Reflect.get(window, "send")([144, 60, 98]);
			window.dispatchEvent(new Event("pagehide"));
		});
		await resume.waitFor();
		assert.equal(
			await page.getByRole("button", { name: "Tạm dừng" }).count(),
			0,
		);
		await page.getByText("Đã nhả phím", { exact: true }).waitFor();
		await resume.click();
		await start.click();
		await page.evaluate(() => Reflect.get(window, "plug")(false));
		await page.getByText(/Chưa thấy cổng/).waitFor();
		await page.evaluate(() => Reflect.get(window, "plug")(true));
		await trigger.waitFor();
		await resume.click();
		assert.equal(await sound.getAttribute("aria-checked"), "false");
		await setup.click();
		await page.evaluate(() => Reflect.get(window, "send")([144, 60, 88]));
		await page.getByText(/Lực phím 88/).waitFor();
		const cookies = await page.context().cookies();
		await page.getByText("Đăng xuất", { exact: true }).click();
		await page.waitForURL("**/login");
		await page.goto("/setup");
		await page.waitForURL("**/login");
		await page.context().addCookies(cookies);
		await page.goto("/setup");
		await page.waitForURL("**/login");
		assert.deepEqual(errors, []);
		console.log("OK · đăng nhập, MIDI, micro, 4 viewport, đăng xuất");
	} finally {
		await browser.close();
	}
}
smoke().catch((e) => {
	console.error(e.message);
	process.exitCode = 1;
});
