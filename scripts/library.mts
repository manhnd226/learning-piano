import assert from "node:assert/strict";
import type { Page } from "playwright";
export async function testLibrary(
	page: Page,
	capture: (name: string) => Promise<void>,
) {
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const note =
		"<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>";
	const file = {
		name: "Bài thử.xml",
		mimeType: "application/xml",
		buffer: Buffer.from(
			`<score-partwise><part-list><score-part id="P"><part-name>Piano</part-name></score-part></part-list><part id="P"><measure number="1"><attributes><divisions>1</divisions></attributes>${note}</measure><measure number="2">${note}</measure></part></score-partwise>`,
		),
	};
	await page.getByRole("link", { name: "Thư viện" }).click();
	await page.getByRole("tab", { name: /Của tôi/ }).waitFor();
	await capture("library");
	await button("Bộ lọc").click();
	await page.getByRole("combobox", { name: "Phong cách" }).click();
	await page.getByRole("option", { name: "Cổ điển" }).click();
	await page.getByText("9 bản nhạc phù hợp").waitFor();
	await button("Đóng").click();
	await button("Giáng sinh").click();
	await page.getByRole("heading", { name: "Jingle Bells" }).waitFor();
	await button("Cổ điển").click();
	await page
		.locator("article", { hasText: "BWV 846" })
		.getByRole("link", { name: "Mở phòng luyện" })
		.click();
	await page.locator(".score-strip svg").waitFor();
	await page.goto("/library");
	await button("Nhập bản nhạc").click();
	const upload = page.locator("#music-file");
	await upload.setInputFiles({
		name: "test.mid",
		mimeType: "audio/midi",
		buffer: Buffer.from(
			"4d546864000000060000000101e04d54726b0000000d00903c508360803c0000ff2f00",
			"hex",
		),
	});
	await page.getByRole("combobox", { name: "Độ chia khuông" }).click();
	await page.getByRole("option", { name: "1/8" }).click();
	await page.getByRole("combobox", { name: /Kênh 1/ }).click();
	await page.getByRole("option", { name: "Tay phải" }).click();
	await page
		.getByRole("combobox", { name: /Kênh 1/ })
		.getByText("Tay phải")
		.waitFor();
	await button("Hủy nhập").click();
	await button("Nhập bản nhạc").click();
	await upload.setInputFiles(file);
	await button("Nghe thử").waitFor();
	await capture("preview");
	await button("Nghe thử").click();
	await button("Dừng").click();
	await page.locator("#license").click();
	await button("Lưu và mở phòng luyện").click();
	await page.waitForURL("**/practice/*");
	const url = page.url();
	const download = await page.request.get(
		`/api/arrangements/${url.split("/").pop()}?original=1`,
	);
	assert.deepEqual(await download.body(), file.buffer);
	await page.locator(".score-strip svg").waitFor();
	await button("Tùy chỉnh").click();
	await page.getByRole("combobox", { name: "Đến ô B" }).click();
	await page.getByRole("option", { name: "Ô 1", exact: true }).click();
	await button("Đóng").click();
	await button("Bắt đầu").click();
	const board = await page.locator(".keys").boundingBox();
	assert.ok(board);
	await page.mouse.click(
		board.x + board.width / 2,
		board.y + board.height * 0.85,
	);
	await page.getByText(/100% chính xác/).waitFor();
	await page.getByText("Đã lưu", { exact: true }).waitFor();
	await page.goto("/");
	await page.getByRole("link", { name: /Tiếp tục luyện · Bài thử/ }).click();
	await page.waitForURL(url);
	await button("Tùy chỉnh").click();
	assert.match(
		await page.getByRole("combobox", { name: "Đến ô B" }).innerText(),
		/Ô 1/,
	);
	await page.goto("/library");
	await page.getByRole("tab", { name: /Của tôi/ }).click();
	await button("Yêu thích Bài thử").click();
	await page
		.locator('[aria-pressed=true][aria-label="Yêu thích Bài thử"]')
		.waitFor();
	await button("Nhập bản nhạc").click();
	await upload.setInputFiles(file);
	await page.getByText(/đã có trong Của tôi/).waitFor();
	await page.goto("/");
	await page.getByText("Đã đồng bộ", { exact: true }).waitFor();
	return {
		url,
		original: `/api/arrangements/${url.split("/").pop()}?original=1`,
		bytes: file.buffer,
	};
}
