// Opens the running dev server in English and fails on any Vietnamese left on screen.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
process.loadEnvFile(".env.local");
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({
	channel: process.env.CHROME_CHANNEL || "chrome",
	args: ["--mute-audio"],
});
const leftovers: string[] = [];
async function scan(page: Page, where: string) {
	const found = await page.evaluate(() => {
		const vietnamese =
			/[À-ỹĐđ]|(^|[^\p{L}])(Sol|phím|tay|nhanh|xem)(?=$|[^\p{L}])/u;
		const names = /Antonín|Dvořák|Für|Frère|solfège|Do, Re, Mi, Fa, Sol/g;
		const out: string[] = [];
		const test = (text: string | null) => {
			if (text && vietnamese.test(text.replace(names, "")))
				out.push(text.replace(/\s+/g, " ").trim().slice(0, 160));
		};
		test(document.title);
		const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walk.nextNode()) {
			const parent = walk.currentNode.parentElement;
			// The language switch is written in the language it leads to.
			if (!parent?.closest('script, style, [lang="vi"]'))
				test(walk.currentNode.textContent);
		}
		for (const el of document.querySelectorAll("body *"))
			if (!el.closest('[lang="vi"]'))
				for (const name of ["aria-label", "placeholder", "title", "alt"])
					test(el.getAttribute(name));
		return [...new Set(out)];
	});
	leftovers.push(...found.map((text) => `${where}: ${text}`));
}
try {
	const page = await browser.newPage({
		baseURL: "http://localhost:3100",
		viewport: { width: 1366, height: 768 },
	});
	page.setDefaultTimeout(20000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.on("console", (m) => {
		if (m.type() === "error" && /hydrat/i.test(m.text()))
			errors.push(
				`${page.url()} ${m
					.text()
					.split("\n")
					.filter((line) => /^\s*[+-] /.test(line))
					.join(" ")
					.slice(0, 600)}`,
			);
	});
	await page.goto("/login");
	assert.equal(await page.locator("html").getAttribute("lang"), "vi");
	await page.getByRole("heading", { name: "Chào bạn trở lại" }).waitFor();
	await page.getByRole("button", { name: "Switch to English" }).click();
	await page.getByRole("heading", { name: "Welcome back" }).waitFor();
	assert.equal(await page.locator("html").getAttribute("lang"), "en");
	await scan(page, "/login");
	await page
		.locator("#email")
		.fill((process.env.ALLOWED_EMAIL ?? "").split(",")[0].trim());
	await page.locator("#password").fill(process.env.LOCAL_PASSWORD ?? "");
	await page.getByRole("button", { name: "Sign in", exact: true }).click();
	await page.waitForURL("/");
	await page.getByRole("button", { name: "Ask AI" }).waitFor();
	await scan(page, "/");

	await page.goto("/learn");
	// Opening every chapter shows all 188 titles and goals.
	for (const chapter of await page
		.locator('.chapters [data-slot="accordion-trigger"], .chapters h3 button')
		.all())
		if ((await chapter.getAttribute("aria-expanded")) === "false")
			await chapter.click();
	assert.equal(await page.locator(".chapters .lesson-row").count(), 188);
	await scan(page, "/learn");

	for (const id of [
		"01",
		"04",
		"07",
		"12",
		"21",
		"24",
		"33",
		"81",
		"113",
		"168",
		"178",
		"185",
	]) {
		await page.goto(`/learn/${id}`);
		await page.locator("h1").waitFor();
		await scan(page, `/learn/${id}`);
		const enter = page.getByRole("button", { name: "Go to exercises" });
		if (await enter.isVisible()) await enter.click();
		await page.getByRole("button", { name: "Guide", exact: true }).click();
		await page.getByRole("dialog").waitFor();
		await scan(page, `/learn/${id} · Guide`);
		await page.getByRole("tab", { name: "Tutor" }).click();
		await scan(page, `/learn/${id} · Tutor`);
		await page.keyboard.press("Escape");
	}
	// Switching inside a lesson keeps the open step.
	await page.goto("/learn/07");
	await page.getByRole("button", { name: "Start", exact: true }).waitFor();
	const heading = page.locator(".drill h2");
	const english = await heading.textContent();
	await page.getByRole("button", { name: "Chuyển sang tiếng Việt" }).click();
	await page.getByRole("button", { name: "Bắt đầu", exact: true }).waitFor();
	assert.notEqual(await heading.textContent(), english);
	await page.getByRole("button", { name: "Switch to English" }).click();
	await page.getByRole("button", { name: "Start", exact: true }).waitFor();
	assert.equal(await heading.textContent(), english);

	await page.goto("/library");
	for (const button of await page
		.getByRole("button", { name: "Source and skills needed" })
		.all())
		await button.click();
	await scan(page, "/library");
	await page.getByRole("searchbox").fill("dewdrop");
	await page.getByRole("heading", { name: "Dewdrop" }).waitFor();
	assert.equal(await page.locator(".pieces article").count(), 1);
	await page.getByRole("searchbox").fill("giọt sương");
	await page.getByRole("heading", { name: "Dewdrop" }).waitFor();
	await page.getByRole("searchbox").fill("");
	await page.getByRole("button", { name: "Filters" }).click();
	const mood = page.getByRole("combobox", { name: "Mood" });
	await mood.click();
	await page.getByRole("option", { name: "Majestic" }).click();
	await scan(page, "/library · Filters");
	assert.ok(await page.getByText(/^[1-9]\d* matching pieces$/).isVisible());
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "Import a piece" }).click();
	await scan(page, "/library · Import");

	for (const path of [
		"/tutor",
		"/practice/binh-minh",
		"/practice/bach-846",
		"/setup",
	]) {
		await page.goto(path);
		await page.locator("h1").waitFor();
		await scan(page, path);
		for (const tab of await page.getByRole("tab").all()) {
			await tab.click();
			await scan(page, `${path} · ${await tab.textContent()}`);
		}
	}
	await page.goto("/practice/binh-minh");
	await page.getByRole("button", { name: "Options" }).click();
	await scan(page, "/practice · Options");
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "Tutor commands" }).click();
	await page.locator("#command").fill("loop bar 1");
	await scan(page, "/practice · Commands");
	await page.getByRole("button", { name: "Loop bars 1–1" }).click();

	for (const [width, height] of [
		[1366, 768],
		[1024, 768],
		[768, 1024],
		[390, 844],
	]) {
		await page.setViewportSize({ width, height });
		for (const [name, path] of [
			["home", "/"],
			["lesson", "/learn/69"],
			["library", "/library"],
			["tutor", "/tutor"],
			["setup", "/setup"],
			["practice", "/practice/binh-minh"],
		]) {
			await page.goto(path);
			await page.locator("h1").waitFor();
			// A screenshot before hydration alters styles and causes false warnings.
			await page.waitForLoadState("networkidle");
			const wide = await page.evaluate(
				() => document.documentElement.scrollWidth - innerWidth,
			);
			assert.ok(wide <= 0, `${path} tràn ngang ${wide}px ở ${width}×${height}`);
			const clipped = await page.evaluate(() =>
				[
					...document.querySelectorAll(
						'[role="tablist"], [role="combobox"] > span',
					),
				]
					.filter((el) => el.scrollWidth - el.clientWidth > 1)
					.map((el) => el.textContent),
			);
			assert.deepEqual(clipped, [], `${path} bị cắt chữ ở ${width}×${height}`);
			const crowded = await page.evaluate(() => {
				const boxes = [
					...document.querySelectorAll("header :is(a, button)"),
				].map((el) => el.getBoundingClientRect());
				return boxes.some((a, i) =>
					boxes
						.slice(i + 1)
						.some(
							(b) =>
								Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 &&
								Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3,
						),
				);
			});
			assert.ok(!crowded, `${path} có nút chồng nhau ở ${width}×${height}`);
			await page.screenshot({
				path: `test-results/english-${name}-${width}.png`,
			});
		}
	}
	assert.deepEqual(leftovers, [], leftovers.join("\n"));
	assert.deepEqual(errors, []);
	console.log("Đã duyệt bản tiếng Anh, không còn chữ tiếng Việt.");
} finally {
	await browser.close();
}
