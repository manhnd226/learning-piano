"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	type InputEvent,
	applyEvent,
	empty,
	normalize,
	silence,
} from "@/lib/midi";
import { Monitor } from "@/lib/music/sound";
import { percentile } from "@/lib/music/geometry";
import { useReportScreen } from "@/components/tutor/screen";

export function usePiano(selected: MIDIInput | undefined, playing: boolean) {
	const [state, render] = useState(empty);
	useReportScreen({ held: state.held.length > 0 });
	const current = useRef(empty);
	const seq = useRef(0);
	const [paused, setPaused] = useState(false);
	const suspended = useRef(false);
	const [generation, bump] = useState(0);
	const [listening, setListening] = useState(false);
	const monitor = useRef(new Monitor());
	const audio = useRef<AudioContext | null>(null);
	const [error, setError] = useState("");
	const started = useRef<number[]>([]);
	const drawn = useRef<number[]>([]);
	const samples = useRef<number[]>([]);
	const [metrics, setMetrics] = useState({ p50: 0, p95: 0, count: 0 });
	const onInput = useRef<((event: InputEvent) => void) | null>(null);
	const onPause = useRef<(() => void) | null>(null);
	const audioContext = useCallback(() => {
		try {
			audio.current ??= new AudioContext();
			const ctx = audio.current;
			if (ctx.state === "suspended")
				void ctx
					.resume()
					.catch(() =>
						setError("Không thể bật âm thanh. Hãy kiểm tra quyền trình duyệt."),
					);
			return ctx;
		} catch {
			setError("Trình duyệt chưa hỗ trợ Web Audio. Thử Chrome hoặc Edge.");
			return null;
		}
	}, []);
	const frame = useRef(0);
	const painted = useCallback(() => {
		if (!started.current.length) return;
		drawn.current.push(...started.current);
		started.current = [];
		if (frame.current) return;
		frame.current = requestAnimationFrame(() => {
			frame.current = 0;
			if (!drawn.current.length) return;
			const now = performance.now();
			const data = samples.current;
			for (const time of drawn.current) data.push(now - time);
			drawn.current = [];
			if (data.length > 512) data.splice(0, data.length - 512);
			setMetrics({
				p50: percentile(data, 0.5),
				p95: percentile(data, 0.95),
				count: data.length,
			});
		});
	}, []);
	const release = useCallback(() => {
		monitor.current.clear();
		current.current = silence(current.current);
		render(current.current);
		started.current = [];
		drawn.current = [];
		bump((n) => n + 1);
	}, []);
	const pause = useCallback(() => {
		suspended.current = true;
		setPaused(true);
		release();
		onPause.current?.();
	}, [release]);
	const resume = () => {
		suspended.current = false;
		setPaused(false);
		if (audio.current) audioContext();
	};
	const reset = useCallback(() => {
		release();
		current.current = empty;
		render(empty);
		samples.current = [];
		setMetrics({ p50: 0, p95: 0, count: 0 });
	}, [release]);
	const input = useCallback(
		(data: ArrayLike<number>, source: string) => {
			if (suspended.current || document.hidden) return;
			const time = performance.now();
			const event = normalize(data, source, ++seq.current, time);
			if (!event) return;
			const next = applyEvent(current.current, event);
			if (next === current.current) return;
			if (source !== "touch") started.current.push(time);
			current.current = next;
			onInput.current?.(event);
			render(next);
			if (listening && playing && audio.current)
				monitor.current.update(audio.current, event, next);
		},
		[listening, playing],
	);
	const latest = useRef(input);
	useEffect(() => {
		latest.current = input;
	}, [input]);
	const previous = useRef<MIDIInput | undefined>(undefined);
	useEffect(() => {
		if (previous.current !== selected) {
			if (
				previous.current &&
				(!selected || previous.current.state === "disconnected")
			)
				pause();
			setListening(false);
			reset();
			previous.current = selected;
		}
		if (!selected) return;
		selected.onmidimessage = (e) => {
			if (e.data) latest.current(e.data, selected.id);
		};
		return () => {
			// The next page may already be listening on the same port.
			selected.onmidimessage = null;
		};
	}, [selected, pause, reset]);
	useEffect(() => {
		const voices = monitor.current;
		const visibility = () => {
			if (document.hidden) pause();
		};
		const leave = () => pause();
		document.addEventListener("visibilitychange", visibility);
		window.addEventListener("pagehide", leave);
		return () => {
			document.removeEventListener("visibilitychange", visibility);
			window.removeEventListener("pagehide", leave);
			voices.clear();
			cancelAnimationFrame(frame.current);
			frame.current = 0;
			void audio.current?.close();
			audio.current = null;
		};
	}, [pause]);
	function toggleMonitor(on: boolean) {
		if (on && !audioContext()) return;
		if (!on) monitor.current.clear();
		setListening(on);
	}
	return {
		state,
		metrics,
		paused,
		resume,
		reset,
		release,
		generation,
		painted,
		onPause,
		onInput,
		error,
		listening,
		toggleMonitor,
		audioContext,
		touch:
			!selected && playing && !paused
				? (data: number[]) => input(data, "touch")
				: undefined,
	};
}
