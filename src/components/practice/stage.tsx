import { useEffect, useRef, useState, type RefObject } from "react";
import { center, full } from "@/lib/music/geometry";
import { type score as original, label, ppq } from "@/lib/practice/score";
import { type Settings, section } from "@/lib/practice/engine";
import { useTr } from "@/components/locale";

export type Paint = (tick: number, rate: number) => void;
export function Stage({
	score,
	settings: s,
	zoom,
	paint,
}: {
	score: typeof original;
	settings: Settings;
	zoom: boolean;
	paint: RefObject<Paint>;
}) {
	const tr = useTr();
	const staff = useRef<HTMLDivElement>(null);
	const roll = useRef<HTMLDivElement>(null);
	const line = useRef<HTMLDivElement>(null);
	const [failed, error] = useState(false);
	const positions = useRef<{ tick: number; x: number }[]>([]);
	const board = zoom ? center : full;
	const long = score.measures.length > 4 || score.notes.length > 32;
	const show = s.staff || s.mode === "stage";
	const fall = (s.fall && s.mode !== "stage") || (failed && show);
	const { targets } = section(s, score);
	const last = useRef({ tick: 0, rate: 1 });
	useEffect(() => {
		const el = staff.current;
		if (!el || !show) return;
		let closed = false;
		const root = document.createElement("div");
		root.style.width = long
			? Math.max(980, score.measures.length * 300, score.notes.length * 42) +
				"px"
			: "980px";
		el.append(root);
		async function draw() {
			if (!score.xml) throw Error();
			const { OpenSheetMusicDisplay } = await import("opensheetmusicdisplay");
			if (closed) return;
			const osmd = new OpenSheetMusicDisplay(root, {
				backend: "svg",
				autoResize: false,
				drawTitle: false,
				drawPartNames: false,
				drawingParameters: "compacttight",
				stretchLastSystemLine: true,
				followCursor: false,
			});
			await osmd.load(score.xml);
			if (closed) return;
			osmd.render();
			const svg = root.querySelector("svg");
			if (!svg) throw Error();
			const width = svg.getBoundingClientRect().width,
				height = svg.getBoundingClientRect().height;
			const cursor = osmd.cursor;
			cursor.show();
			const marks: typeof positions.current = [];
			while (!cursor.Iterator.EndReached && marks.length < 10000) {
				const box = cursor.cursorElement.getBoundingClientRect();
				marks.push({
					tick: Math.round(
						cursor.Iterator.CurrentSourceTimestamp.RealValue * 4 * ppq,
					),
					x:
						(box.left + box.width / 2 - svg.getBoundingClientRect().left) /
						width,
				});
				cursor.next();
			}
			cursor.hide();
			if (
				!width ||
				marks.some((m) => !Number.isFinite(m.x) || m.x < 0 || m.x > 1) ||
				score.notes.some(
					(n) =>
						!marks.some((m) => m.tick === Math.round(n.displayTick ?? n.tick)),
				)
			)
				throw Error();
			positions.current = marks;
			// Ledger-line notes can extend past the page height OSMD reports.
			const ink = svg.getBBox();
			const top = Math.min(0, ink.y - 2);
			const bottom = Math.max(height, ink.y + ink.height + 2);
			svg.setAttribute("viewBox", `0 ${top} ${width} ${bottom - top}`);
			svg.setAttribute("preserveAspectRatio", "none");
			if (!long) root.style.width = "100%";
			root.replaceChildren(svg);
			error(false);
			paint.current(last.current.tick, last.current.rate);
		}
		draw().catch(() => {
			if (!closed) error(true);
		});
		return () => {
			closed = true;
			positions.current = [];
			root.remove();
		};
	}, [paint, show, score, long]);
	useEffect(() => {
		paint.current = (tick, rate) => {
			last.current = { tick, rate };
			if (line.current) {
				const marks = positions.current;
				const current = marks.findLast((m) => m.tick <= tick) ?? marks[0];
				const next = marks.find((m) => m.tick > tick);
				if (current) {
					const x =
						current.x +
						(next
							? ((next.x - current.x) * Math.max(0, tick - current.tick)) /
								(next.tick - current.tick)
							: 0);
					const container = staff.current;
					if (long && container) {
						const width = container.firstElementChild?.clientWidth ?? 0;
						const offset = Math.max(
							0,
							Math.min(
								width - container.clientWidth,
								x * width - container.clientWidth * 0.36,
							),
						);
						container.scrollLeft = offset;
						line.current.style.left = `${x * width - offset}px`;
					} else line.current.style.left = `${x * 100}%`;
				}
			}
			if (!roll.current) return;
			const now = score.milliseconds(tick);
			const span = 2900 * rate;
			for (const bar of roll.current
				.children as HTMLCollectionOf<HTMLElement>) {
				const start = Number(bar.dataset.start);
				const end = Number(bar.dataset.end);
				if (end <= now || start > now + span) {
					if (bar.style.visibility !== "hidden")
						bar.style.visibility = "hidden";
					continue;
				}
				bar.style.visibility = "visible";
				bar.style.bottom = `${((start - now) / span) * 100}%`;
				bar.style.height = `${((end - start) / span) * 100}%`;
			}
		};
		paint.current(last.current.tick, last.current.rate);
	});
	return (
		<>
			{show && (
				<div
					className="score-strip"
					role="img"
					style={{ height: failed ? 0 : 1.48 * s.scale }}
					aria-label={tr("Khuông nhạc hai tay")}
				>
					<div className="overflow-hidden" ref={staff} />
					<div className="playhead" hidden={s.mode === "stage"} ref={line} />
				</div>
			)}
			{failed && show && (
				<p role="alert">
					{tr(
						"Không thể hiển thị khuông. Bạn vẫn có thể tập các nốt đã kiểm tra bên dưới.",
					)}
				</p>
			)}
			{fall && (
				<div
					className={zoom ? "roll close-up" : "roll"}
					ref={roll}
					style={{
						height: 1.26 * s.scale,
						backgroundSize: `${100 / board.whites}% 100%`,
					}}
					aria-hidden
				>
					{targets.map((n) => {
						const k = board.keys.find((k) => k.pitch === n.pitch);
						if (!k) return null;
						return (
							<div
								key={n.id}
								data-start={score.milliseconds(n.tick)}
								data-end={score.milliseconds(n.end)}
								className={
									n.hand === "?"
										? "bg-primary"
										: n.hand === "T"
											? "bg-(--color-left)"
											: "bg-(--color-right)"
								}
								style={{
									left: `${((k.x + k.width * 0.06) / board.whites) * 100}%`,
									width: `${((k.width * 0.88) / board.whites) * 100}%`,
								}}
							>
								{zoom && s.names !== "none" && (
									<span>{tr(label(n.pitch, s.names))}</span>
								)}
								<span>
									{tr(n.hand)}
									{s.fingers ? n.finger : ""}
								</span>
							</div>
						);
					})}
				</div>
			)}
		</>
	);
}
