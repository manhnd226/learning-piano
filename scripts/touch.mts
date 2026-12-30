import { webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
process.loadEnvFile(".env.local");
const browser = await webkit.launch();
try {
	const page = await browser.newPage({
		baseURL: "http://localhost:3100",
		hasTouch: true,
		isMobile: true,
		deviceScaleFactor: 2,
		viewport: { width: 768, height: 1024 },
	});
	page.setDefaultTimeout(10000);
	const errors: string[] = [];
	page.on("pageerror", (e) => {
		errors.push(e.message);
	});
	await page.goto("/login");
	await page.locator('button[type="submit"]:enabled').waitFor();
	await page.fill(
		"#email",
		(process.env.ALLOWED_EMAIL ?? "").split(",")[0].trim(),
	);
	await page.fill("#password", process.env.LOCAL_PASSWORD ?? "");
	await page.getByRole("button", { name: "Đăng nhập" }).tap();
	await page.waitForURL("http://localhost:3100/");
	await page.getByRole("link", { name: "Phòng đàn", exact: true }).click();
	await page.waitForURL("**/setup");
	await page
		.locator("button:enabled")
		.filter({ hasText: "Kết nối đàn" })
		.waitFor();
	await page.getByRole("tab", { name: "Chơi tự do" }).tap();
	await page.getByRole("switch", { name: "Phóng to" }).tap();
	await page.getByRole("combobox", { name: "Số chỉ nhịp" }).tap();
	await page.getByRole("option", { name: "3/4" }).tap();
	assert.equal(
		await page.getByRole("combobox", { name: "Số chỉ nhịp" }).innerText(),
		"3/4",
	);
	mkdirSync("test-results", { recursive: true });
	const keys = page.locator("canvas");
	for (const [width, height] of [
		[768, 1024],
		[1024, 768],
	]) {
		await page.setViewportSize({ width, height });
		await keys.scrollIntoViewIfNeeded();
		const box = await keys.boundingBox();
		assert(box);
		await keys.tap({ position: { x: box.width / 2, y: box.height * 0.8 } });
		await page.getByText("Lực phím 88 / 127").waitFor();
		await page.getByText("Đã nhả phím").waitFor();
		assert(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
		assert(
			await keys.evaluate(
				(c) =>
					c instanceof HTMLCanvasElement &&
					Math.abs(c.width - 2 * c.clientWidth) < 2,
			),
		);
		await page.screenshot({
			path: `test-results/touch-${width}.png`,
			fullPage: true,
		});
	}
	await page.getByRole("button", { name: "Đăng xuất" }).tap();
	await page.waitForURL("**/login");
	assert.deepEqual(errors, []);
	console.log("OK · WebKit cảm ứng, nhịp 3/4, hai hướng màn hình");
} finally {
	await browser.close();
}
