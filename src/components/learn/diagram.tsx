import { Notation } from "./notation";
import { center } from "@/lib/music/geometry";
import type { Lesson } from "@/lib/learn/course";
import { note } from "@/lib/midi";
import { motions } from "@/lib/learn/hands";
import { HandMotion } from "./hands";
import { useTr } from "@/components/locale";
export function Diagram({ lesson: l }: { lesson: Lesson }) {
	const tr = useTr();
	const id = Number(l.id);
	const hands = motions(l.id);
	if (hands.length)
		return (
			<div className="hand-lesson grid min-w-0 gap-3">
				<HandMotion key={l.id} motions={hands} />
				{id > 24 && <Score lesson={l} />}
			</div>
		);
	if (id > 24) return <Score lesson={l} />;
	const caption =
		id === 1
			? "USB-B vào đàn · USB-C vào máy"
			: id === 2
				? "Vai thả lỏng · Hai chân vững"
				: id === 3
					? "Cẳng tay và mu bàn tay gần thẳng hàng"
					: id === 4
						? "Tay trái (T) · Tay phải (P)"
						: id === 12
							? "Pedal vang ở bên phải"
							: id === 7
								? "C4 ở bên trái nhóm hai phím đen"
								: "Các phím trong ví dụ đầu tiên";
	const focus = l.exercises[0].pattern;
	return (
		<figure className="diagram">
			<svg
				viewBox="0 0 360 154"
				role="img"
				aria-label={tr(caption)}
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				{id === 1 ? (
					<g>
						<path d="M62 83v15q0 30 30 30h176q30 0 30-30V83" />
						<path d="M41 83V46h42v37Zm7-37V26l6-6h16l6 6v20m-21-8h14M279 83V46h38v37Zm6-37V23q0-4 5-4h16q5 0 5 4v23m-20-16h14" />
						<g stroke="none" fill="currentColor" textAnchor="middle">
							<text x="134" y="70">
								{tr("Đàn")}
							</text>
							<text x="221" y="70">
								{tr("Máy")}
							</text>
						</g>
					</g>
				) : id === 2 ? (
					<g>
						<circle cx="126" cy="22" r="14" />
						<path d="M126 37l-7 49 55 2 7 46h23M126 46l17 30 56-1 9 5M93 91h52v5H93Zm6 5v38m40-38v38M200 81h92V66h-54v11h-38Zm76 0v53M83 135h215" />
						<path strokeDasharray="4 5" d="M116 18v70M143 66h67" />
					</g>
				) : id === 3 ? (
					<g>
						<path d="M28 45q80 16 153 11 32-7 66-4 34 7 46 46 0 10-9 6l-23-27q-12-9-24-2l16 23q-1 11-12 5l-22-20q-23 7-38 1H28M160 107h170v13H160Z" />
						<path strokeDasharray="6 6" d="M43 66H225" />
						<path d="m269 25 9 10m11-17 1 12m21-6-9 12" />
					</g>
				) : id === 4 ? (
					[0, 1].map((side) => (
						<g
							key={side}
							transform={side ? "translate(360 0) scale(-1 1)" : undefined}
						>
							<path d="M57 142V124Q33 115 33 91V62Q41 53 48 62V88 38Q55 26 64 38V84 27Q73 15 81 27V82 35Q89 25 98 35V88L122 66Q138 58 138 74L108 119V142" />
							{[
								[128, 55],
								[92, 22],
								[73, 15],
								[55, 24],
								[35, 49],
							].map(([x, y], i) => (
								<text
									key={x}
									transform={`translate(${x} ${y})${side ? " scale(-1 1)" : ""}`}
									textAnchor="middle"
									fill="currentColor"
									stroke="none"
									fontSize="14"
								>
									{i + 1}
								</text>
							))}
						</g>
					))
				) : id === 12 ? (
					<g>
						<path d="M65 33h230v22H65z" />
						{[120, 180, 240].map((x) => (
							<path
								key={x}
								fill={x === 240 ? "currentColor" : "none"}
								d={`M${x} 55l-10 55q10 14 20 0l-5-55Z`}
							/>
						))}
					</g>
				) : (
					<g transform="translate(15 20)">
						{center.keys.map((k) => (
							<rect
								key={k.pitch}
								x={k.x * 22}
								width={k.width * 22}
								height={k.height * 105}
								fill={
									focus.includes(k.pitch)
										? "var(--color-primary)"
										: k.black
											? "var(--color-background)"
											: "var(--color-foreground)"
								}
								stroke="var(--color-background)"
								strokeWidth="1"
								rx="2"
							/>
						))}
						{id === 7 && (
							<path
								d="M182 75v-5h32v5M166 120v-12"
								stroke="var(--color-left)"
								strokeWidth="4"
							/>
						)}
					</g>
				)}
			</svg>
			<figcaption>
				{tr(caption)}
				{id > 4 && id !== 12 && (
					<span>
						{focus
							.map((n) =>
								n === -1 ? tr("Giữ") : n === 0 ? tr("Nghỉ") : tr(note(n)),
							)
							.join(" · ")}
					</span>
				)}
			</figcaption>
		</figure>
	);
}
function Score({ lesson: l }: { lesson: Lesson }) {
	const tr = useTr();
	return (
		<figure className="diagram">
			<Notation task={l.exercises[0]} />
			<figcaption>
				{tr("Đọc từ trái sang phải · Các nốt thẳng hàng đánh cùng lúc")}
			</figcaption>
		</figure>
	);
}
