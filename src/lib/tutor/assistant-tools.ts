const empty = { type: "OBJECT", properties: {} };
export const assistantTools = [
	{
		name: "look_at_screen",
		description:
			"Xem màn hình người học đang mở, gồm bài học hoặc nốt nhạc của đoạn đang tập, đúng nốt đang tới, phím vừa bấm nhầm và danh sách nút có đánh số.",
		behavior: "BLOCKING",
		parameters: empty,
	},
	{
		name: "point_at",
		description:
			"Làm nổi một nút trong danh sách mới nhất của look_at_screen. Không bấm nút.",
		behavior: "BLOCKING",
		parameters: {
			type: "OBJECT",
			properties: { id: { type: "INTEGER" } },
			required: ["id"],
		},
	},
];
const mark = "data-ai-focus";
export function clearPointer() {
	for (const el of document.querySelectorAll(`[${mark}]`))
		el.removeAttribute(mark);
}
export function point(el: Element) {
	clearPointer();
	el.setAttribute(mark, "");
	el.scrollIntoView({ block: "center" });
}
// Only names of visible controls leave the page. Personal titles are marked
// data-private and the assistant never lists its own buttons.
export function listControls() {
	const root =
		[...document.querySelectorAll('[role="dialog"]')].at(-1) ?? document;
	const seen: { el: Element; text: string; near: boolean }[] = [];
	for (const el of root.querySelectorAll(
		'button, a[href], [role="tab"], [role="switch"], [role="combobox"]',
	)) {
		if (
			el.closest("[data-private], [data-assistant]") ||
			!el.checkVisibility() ||
			el.matches(":disabled")
		)
			continue;
		const labels = (el as HTMLButtonElement).labels;
		const name = (
			el.getAttribute("aria-label") ||
			labels?.[0]?.textContent ||
			el.textContent ||
			""
		)
			.replace(/\s+/g, " ")
			.trim();
		if (!name) continue;
		const title = el.closest("article, li")?.querySelector("h2")?.textContent;
		const box = el.getBoundingClientRect();
		seen.push({
			el,
			text: (title && !name.includes(title)
				? `${name} (${title})`
				: name
			).slice(0, 90),
			near: box.bottom > 0 && box.top < innerHeight,
		});
	}
	// Keep what the learner can see when a long page exceeds the limit.
	return seen.sort((a, b) => Number(b.near) - Number(a.near)).slice(0, 60);
}
