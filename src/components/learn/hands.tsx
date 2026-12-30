"use client";
import { useEffect, useId, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { board, key, pose, span, whites, type Motion } from "@/lib/learn/hands";
import { label } from "@/lib/practice/score";
import { useTr } from "@/components/locale";

const unit = 40;
const height = 440;
type Point = [x: number, y: number];

// A finger or thumb: a smooth centre line whose width narrows to a round tip.
function limb(points: Point[], radii: number[]) {
	const curve = (v: number[], s: number, t: number) => {
		const [a, b, c, d] = [
			v[s - 1] ?? v[s],
			v[s],
			v[s + 1],
			v[s + 2] ?? v[s + 1],
		];
		return (
			0.5 *
			(2 * b +
				(c - a) * t +
				(2 * a - 5 * b + 4 * c - d) * t * t +
				(3 * b - a - 3 * c + d) * t * t * t)
		);
	};
	const xs = points.map((p) => p[0]);
	const ys = points.map((p) => p[1]);
	const line: number[][] = [];
	const detail = 14;
	for (let i = 0; i <= (points.length - 1) * detail; i++) {
		const s = Math.min(points.length - 2, Math.floor(i / detail));
		const t = i / detail - s;
		line.push([curve(xs, s, t), curve(ys, s, t), curve(radii, s, t)]);
	}
	const left: number[][] = [];
	const right: number[][] = [];
	let angle = 0;
	line.forEach(([x, y, r], i) => {
		const a = line[Math.max(0, i - 1)];
		const b = line[Math.min(line.length - 1, i + 1)];
		angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
		left.push([x + Math.sin(angle) * r, y - Math.cos(angle) * r]);
		right.unshift([x - Math.sin(angle) * r, y + Math.cos(angle) * r]);
	});
	const [x, y, r] = line[line.length - 1];
	const tip = Array.from({ length: 9 }, (_, i) => {
		const a = angle - Math.PI / 2 + (Math.PI * (i + 1)) / 10;
		return [x + Math.cos(a) * r, y + Math.sin(a) * r];
	});
	return {
		path: `M${[...left, ...tip, ...right].map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`,
		angle: (angle * 180) / Math.PI + 90,
	};
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f;
// Drawn for the right hand, thumb first, around the middle finger. The left hand is mirrored.
const tips = [212, 176, 166, 173, 196];
const knuckles: Point[] = [
	[-44, 376],
	[-47, 300],
	[-16, 290],
	[16, 295],
	[45, 312],
];
const widths = [
	[21, 16, 13.5],
	[18, 15, 11.5],
	[18.5, 15.5, 12],
	[17.5, 14.5, 11.5],
	[15.5, 12.5, 10],
];
const nails = [11, 9.5, 10, 9.5, 8];

function shape(tuck: number, press: number[]) {
	const lean = tuck * 7;
	const fingers = tips.map((top, n) => {
		const follow = [0, 0.15, 0, 0.6, 0.6][n];
		const x = (n - 2) * unit + (n ? lean * follow : tuck * unit);
		const y = top + press[n] * 5;
		const [kx, ky] = knuckles[n];
		const middle: Point = n
			? [mix(kx + lean, x, 0.62), mix(ky, y, 0.52) - 2]
			: [mix(-84, -6, tuck / 3), mix(296, 300, tuck / 3)];
		return {
			name: n + 1,
			x,
			y,
			number: n
				? middle
				: ([mix(middle[0], x, 0.42), mix(middle[1], y, 0.42)] as Point),
			...limb([[kx + lean, ky], middle, [x, y]], widths[n]),
		};
	});
	const web = Math.max(0, 1 - tuck) * 15;
	const e = lean;
	const palm = `M${-65 + e - web} ${302 + web * 1.6}C${-64 + e} ${284 + web * 1.6} ${-50 + e} 280 ${-34 + e} 281C${-10 + e} 270 ${22 + e} 274 ${34 + e} 286C${54 + e} 292 ${63 + e} 304 ${62 + e} 322C${62 + e} 362 ${50 + e * 0.6} 392 43 420L44 470H-44L-43 422C-52 404 ${-66 + e * 0.7} 384 ${-66 + e - web * 0.3} 356Z`;
	return { fingers, palm, lean };
}

function Nail({ size, at }: { size: number; at: string }) {
	const w = size * 0.72;
	return (
		<g transform={at}>
			<path
				d={`M${-w} 9V0Q${-w} -9 0 -9Q${w} -9 ${w} 0V9Q0 14 ${-w} 9Z`}
				fill="var(--color-nail)"
				stroke="var(--color-skin-line)"
				strokeOpacity=".45"
			/>
			<path
				d={`M${-w * 0.9} -3Q${-w * 0.7} -8.6 0 -8.6Q${w * 0.7} -8.6 ${w * 0.9} -3Q0 -7 ${-w * 0.9} -3Z`}
				fill="var(--color-foreground)"
			/>
		</g>
	);
}

export function HandScene({
	motion,
	index,
	ms,
}: {
	motion: Motion;
	index: number;
	ms: number;
}) {
	const tr = useTr();
	const id = useId();
	const { hand, steps, from } = motion;
	const now = pose(steps, index, ms);
	const side = hand === "P" ? 1 : -1;
	const { fingers, palm, lean } = shape(now.tuck, now.press);
	const thumb = fingers[0];
	const solid = [...fingers.slice(1), { name: "palm", path: palm }];
	const down = new Map(
		now.press.flatMap((p, i) => (p ? [[key(hand, now, i + 1), p]] : [])),
	);
	const goal = steps[index].goal;
	const place = (dx: number, dy: number) => {
		const scale = 1 + now.lift * 0.05;
		return `translate(${(now.base + 2.5) * unit + dx} ${now.away + dy + 300}) scale(${scale * side} ${scale}) translate(0 -300)`;
	};
	const nail = (n: number) =>
		`translate(${fingers[n].x} ${fingers[n].y}) rotate(${fingers[n].angle - (n ? 6 : 0)}) translate(0 -1)`;
	const color = hand === "P" ? "var(--color-right)" : "var(--color-left)";
	const skin = `url(#${id}skin)`;
	return (
		<svg
			className="hand-scene"
			viewBox={`${from * unit - 6} 0 ${span * unit + 12} ${height}`}
			role="img"
			aria-label={tr(
				`${hand === "P" ? "Tay phải" : "Tay trái"} nhìn từ trên xuống phím đàn. ${steps[index].text}`,
			)}
		>
			<defs>
				<linearGradient
					id={`${id}skin`}
					gradientUnits="userSpaceOnUse"
					x1="0"
					y1="170"
					x2="0"
					y2="440"
				>
					<stop stopColor="var(--color-nail)" />
					<stop offset=".5" stopColor="var(--color-skin)" />
				</linearGradient>
				<linearGradient id={`${id}ivory`} x2="0" y2="1">
					<stop stopColor="var(--color-muted)" />
					<stop offset=".2" stopColor="var(--color-foreground)" />
				</linearGradient>
				<linearGradient id={`${id}ebony`} x2="0" y2="1">
					<stop offset=".84" stopColor="var(--color-card)" />
					<stop offset=".9" stopColor="var(--color-border)" />
					<stop offset="1" stopColor="var(--color-background)" />
				</linearGradient>
			</defs>
			{whites.map((k, i) => {
				const press = down.get(i) ?? 0;
				return (
					<g key={k.pitch}>
						<text
							x={(i + 0.5) * unit}
							y="22"
							textAnchor="middle"
							fontSize="14"
							fill={press > 0.4 ? "var(--color-primary)" : "var(--color-muted)"}
						>
							{tr(label(k.pitch, "solfege"))}
						</text>
						<path
							d={`M${i * unit + 0.75} 36h38.5v${190 + press * 4}q0 5-5 5h-28.5q-5 0-5-5Z`}
							fill={press > 0.4 ? "var(--color-primary)" : `url(#${id}ivory)`}
						/>
						{k.pitch % 12 === 0 && (
							<text
								x={(i + 0.5) * unit}
								y="222"
								textAnchor="middle"
								fontSize="13"
								fontWeight="500"
								fill="var(--color-background)"
							>
								C{k.pitch / 12 - 1}
							</text>
						)}
					</g>
				);
			})}
			{goal !== undefined && (
				<rect
					x={goal * unit}
					y="36"
					width={5 * unit}
					height="195"
					rx="5"
					fill={color}
					fillOpacity=".32"
					stroke={color}
					strokeWidth="2.5"
					strokeDasharray="7 5"
				/>
			)}
			{board.keys
				.filter((k) => k.black)
				.map((k) => (
					<path
						key={k.pitch}
						d={`M${k.x * unit} 36h${k.width * unit}v115q0 5-5 5h${10 - k.width * unit}q-5 0-5-5Z`}
						fill={`url(#${id}ebony)`}
					/>
				))}
			<g
				transform={place(7 + now.lift * 16, 9 + now.lift * 20)}
				fill="var(--color-background)"
				opacity=".3"
			>
				{[thumb, ...solid].map(({ name, path }) => (
					<path key={name} d={path} />
				))}
			</g>
			<g transform={place(0, -now.lift * 8)}>
				<path
					d={thumb.path}
					fill={skin}
					stroke="var(--color-skin-line)"
					strokeWidth="3"
				/>
				<Nail size={nails[0]} at={nail(0)} />
				{solid.map(({ name, path }) => (
					<path
						key={name}
						d={path}
						stroke="var(--color-skin-line)"
						strokeWidth="3"
						strokeLinejoin="round"
					/>
				))}
				{solid.map(({ name, path }) => (
					<path key={name} d={path} fill={skin} />
				))}
				{/* Beside the palm the thumb joins it. Underneath, only its outline shows. */}
				<g opacity={Math.max(0, 1 - now.tuck * 2)}>
					<path d={thumb.path} fill={skin} />
					<Nail size={nails[0]} at={nail(0)} />
				</g>
				<path
					d={thumb.path}
					opacity={Math.min(1, Math.max(0, now.tuck - 0.5))}
					fill="var(--color-foreground)"
					fillOpacity=".16"
					stroke="var(--color-background)"
					strokeWidth="2"
					strokeDasharray="5 5"
				/>
				<path
					d={knuckles
						.slice(1)
						.map(([x, y]) => `M${x + lean - 7} ${y + 4}q7 -5 14 0`)
						.join("")}
					fill="none"
					stroke="var(--color-skin-line)"
					strokeOpacity=".5"
					strokeWidth="1.6"
					strokeLinecap="round"
				/>
				<path d="M-56 426Q0 412 56 426L64 640H-64Z" fill={color} />
				{fingers.map((f, n) => (
					<g key={f.name}>
						{n > 0 && <Nail size={nails[n]} at={nail(n)} />}
						<g transform={`translate(${f.number}) scale(${side} 1)`}>
							<circle r="11" fill="var(--color-background)" />
							<text
								y="5"
								textAnchor="middle"
								fontSize="14"
								fontWeight="500"
								fill="var(--color-foreground)"
							>
								{f.name}
							</text>
						</g>
					</g>
				))}
			</g>
		</svg>
	);
}

export function HandMotion({ motions }: { motions: Motion[] }) {
	const tr = useTr();
	const [chosen, choose] = useState(0);
	const [clock, setClock] = useState({ index: 0, ms: 0 });
	// "step" plays the current step once and then waits for the learner.
	const [run, setRun] = useState<"play" | "step" | "stop">("stop");
	const motion = motions[chosen];
	const { steps } = motion;
	useEffect(() => {
		if (matchMedia("(prefers-reduced-motion: reduce)").matches)
			setClock({ index: 1, ms: Infinity });
		else setRun("play");
	}, []);
	useEffect(() => {
		if (run === "stop") return;
		let last = performance.now();
		let frame = requestAnimationFrame(tick);
		function tick(time: number) {
			const passed = Math.min(60, Math.max(0, time - last));
			last = time;
			setClock(({ index, ms }) => {
				const { move, hold } = steps[index];
				if (run === "play" && ms >= move + hold)
					return { index: (index + 1) % steps.length, ms: 0 };
				return { index, ms: ms + passed };
			});
			frame = requestAnimationFrame(tick);
		}
		return () => cancelAnimationFrame(frame);
	}, [run, steps]);
	const settled = run === "step" && clock.ms >= steps[clock.index].move;
	useEffect(() => {
		if (settled) setRun("stop");
	}, [settled]);
	const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
	function step(change: number) {
		const index = (clock.index + change + steps.length) % steps.length;
		// Going back shows the finished position. Only forward steps are acted out.
		const jump = change < 0 || still();
		setClock({ index, ms: jump ? Infinity : 0 });
		setRun(jump ? "stop" : "step");
	}
	return (
		<figure className="diagram hand-motion">
			{motions.length > 1 && (
				<div className="flex flex-wrap gap-2">
					{motions.map((m, i) => (
						<Button
							key={m.id}
							variant="outline"
							className="flex-1 px-3 aria-pressed:border-primary aria-pressed:text-primary"
							aria-pressed={i === chosen}
							onClick={() => {
								choose(i);
								setClock({
									index: still() ? 1 : 0,
									ms: still() ? Infinity : 0,
								});
								setRun(still() ? "stop" : "play");
							}}
						>
							{tr(m.title)}
						</Button>
					))}
				</div>
			)}
			<HandScene motion={motion} index={clock.index} ms={clock.ms} />
			<figcaption aria-live={run === "play" ? "off" : "polite"}>
				{tr(steps[clock.index].text)}
			</figcaption>
			<div className="flex justify-center gap-2">
				<Button
					variant="outline"
					className="px-3"
					aria-label={tr("Động tác trước")}
					onClick={() => step(-1)}
				>
					<ChevronLeft size={18} />
				</Button>
				<Button
					variant="outline"
					onClick={() => {
						if (run !== "play" && clock.ms === Infinity)
							setClock({ index: (clock.index + 1) % steps.length, ms: 0 });
						setRun(run === "play" ? "stop" : "play");
					}}
				>
					{run === "play" ? <Pause size={16} /> : <Play size={16} />}
					{run === "play" ? tr("Dừng hình") : tr("Xem động tác")}
				</Button>
				<Button
					variant="outline"
					className="px-3"
					aria-label={tr("Động tác sau")}
					onClick={() => step(1)}
				>
					<ChevronRight size={18} />
				</Button>
			</div>
		</figure>
	);
}
