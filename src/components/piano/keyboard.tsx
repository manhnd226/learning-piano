"use client";
import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { center, full, hitTest } from "@/lib/music/geometry";
import { note, type PianoState } from "@/lib/midi";
import { useTr } from "@/components/locale";

type Props = {
	state: PianoState;
	label?: string;
	markers?: number[];
	hideLabels?: boolean;
	zoom: boolean;
	play?: (data: number[]) => void;
	painted: () => void;
};
export function Keyboard({
	label,
	state,
	zoom,
	play,
	painted,
	markers,
	hideLabels,
}: Props) {
	const tr = useTr();
	const canvas = useRef<HTMLCanvasElement>(null);
	const redraw = useRef<() => void>(() => {});
	const pointers = useRef(new Map<number, number>());
	const [cursor, setCursor] = useState(60);
	const [focused, setFocused] = useState(false);
	const board = zoom ? center : full;
	useLayoutEffect(() => {
		const el = canvas.current;
		if (!el) return;
		function draw() {
			if (!el) return;
			const ctx = el.getContext("2d");
			if (!ctx) return;
			const w = el.clientWidth,
				h = el.clientHeight;
			if (w < board.whites * 2 || !h) return;
			const ratio = window.devicePixelRatio || 1;
			if (
				el.width !== Math.round(w * ratio) ||
				el.height !== Math.round(h * ratio)
			) {
				el.width = Math.round(w * ratio);
				el.height = Math.round(h * ratio);
			}
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			const styles = getComputedStyle(el);
			const color = (name: string) =>
				styles.getPropertyValue(`--color-${name}`).trim();
			const bg = color("background"),
				ivory = color("foreground"),
				gold = color("primary"),
				ring = color("success");
			ctx.fillStyle = bg;
			ctx.fillRect(0, 0, w, h);
			const unit = w / board.whites;
			const white = ctx.createLinearGradient(0, 0, 0, h);
			white.addColorStop(0, color("muted"));
			white.addColorStop(0.26, ivory);
			white.addColorStop(0.94, ivory);
			white.addColorStop(1, color("muted"));
			const dark = ctx.createLinearGradient(0, 0, 0, h * 0.625);
			dark.addColorStop(0, bg);
			dark.addColorStop(0.84, color("card"));
			dark.addColorStop(0.91, color("border"));
			dark.addColorStop(1, bg);
			for (const key of board.keys) {
				const x = key.x * unit + 0.5,
					width = key.width * unit - 1,
					height = key.height * h;
				const down = state.held.includes(key.pitch),
					sustained = state.sustained.includes(key.pitch);
				ctx.beginPath();
				ctx.roundRect(x, 0, width, height - (down ? 3 : 0), [
					0,
					0,
					Math.min(4, width / 4),
					Math.min(4, width / 4),
				]);
				ctx.fillStyle = down
					? gold
					: sustained
						? ring
						: key.black
							? dark
							: white;
				ctx.fill();
				if (key.black) {
					ctx.strokeStyle = bg;
					ctx.lineWidth = 1;
					ctx.stroke();
				}
				if (markers?.includes(key.pitch)) {
					ctx.fillStyle = key.black ? gold : bg;
					ctx.beginPath();
					ctx.arc(
						x + width / 2,
						height * (key.black ? 0.77 : 0.7),
						Math.min(7, width * 0.26),
						0,
						Math.PI * 2,
					);
					ctx.fill();
				}
				if (
					!hideLabels &&
					key.pitch % 12 === 0 &&
					(unit > 15 || key.pitch === 60)
				) {
					ctx.fillStyle = bg;
					ctx.font = `bold ${Math.max(8, Math.min(unit * 0.68, 13))}px sans-serif`;
					ctx.textAlign = "center";
					ctx.fillText(
						`C${key.pitch / 12 - 1}`,
						x + width / 2,
						h - 13,
						Math.max(9, width),
					);
				}
				if (focused && cursor === key.pitch) {
					ctx.fillStyle = key.black ? ivory : bg;
					ctx.fillRect(x + 1, height - 8, width - 2, 3);
				}
			}
			painted();
		}
		redraw.current = draw;
		draw();
	}, [state, board, cursor, focused, painted, markers, hideLabels]);
	useLayoutEffect(() => {
		const el = canvas.current;
		if (!el) return;
		const resize = new ResizeObserver(() => redraw.current());
		resize.observe(el);
		return () => resize.disconnect();
	}, []);
	function point(e: PointerEvent<HTMLCanvasElement>, end = false) {
		if (!play) return;
		const rect = e.currentTarget.getBoundingClientRect();
		const pitch = end
			? undefined
			: hitTest(
					board,
					(e.clientX - rect.left) / rect.width,
					(e.clientY - rect.top) / rect.height,
				);
		const prev = pointers.current.get(e.pointerId);
		if (prev === pitch) return;
		pointers.current.delete(e.pointerId);
		if (prev !== undefined && ![...pointers.current.values()].includes(prev))
			play([128, prev, 0]);
		if (pitch !== undefined) {
			if (![...pointers.current.values()].includes(pitch))
				play([144, pitch, 88]);
			pointers.current.set(e.pointerId, pitch);
		}
	}
	return (
		<canvas
			ref={canvas}
			className="keys"
			aria-label={
				label ??
				(play
					? tr("Đàn mô phỏng. Mũi tên để chọn nốt, giữ phím cách để chơi. ") +
						tr(note(cursor))
					: zoom
						? tr("Đàn MIDI từ C3 đến C5")
						: tr("Đàn MIDI 88 phím"))
			}
			tabIndex={play ? 0 : undefined}
			onFocus={() => setFocused(true)}
			onBlur={() => {
				setFocused(false);
				pointUp();
			}}
			onKeyDown={(e) => {
				if (!play) return;
				if (["ArrowLeft", "ArrowRight", " "].includes(e.key))
					e.preventDefault();
				if (e.key === " " && !e.repeat) {
					pointUp();
					pointers.current.set(-1, cursor);
					play([144, cursor, 88]);
				}
				if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
					pointUp();
					setCursor((c) =>
						Math.min(
							zoom ? 72 : 108,
							Math.max(zoom ? 48 : 21, c + (e.key === "ArrowLeft" ? -1 : 1)),
						),
					);
				}
			}}
			onKeyUp={(e) => {
				if (e.key === " ") pointUp();
			}}
			onPointerDown={(e) => {
				if (!play || e.button !== 0) return;
				e.currentTarget.setPointerCapture(e.pointerId);
				point(e);
			}}
			onPointerMove={(e) => {
				if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
			}}
			onLostPointerCapture={(e) => point(e, true)}
			onPointerCancel={(e) => point(e, true)}
			onPointerUp={(e) => point(e, true)}
		>
			{state.held.map((n) => tr(note(n))).join(", ")}
		</canvas>
	);
	function pointUp() {
		const n = pointers.current.get(-1);
		if (n === undefined) return;
		pointers.current.delete(-1);
		play?.([128, n, 0]);
	}
}
