"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Cable, Play, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
	Select,
	SelectTrigger,
	SelectValue,
	SelectContent,
	SelectItem,
} from "@/components/ui/select";
import { Keyboard } from "@/components/piano/keyboard";
import { usePiano } from "@/components/piano/use-piano";
import type { useMidi } from "@/components/piano/use-midi";
import type { Lesson, Exercise } from "@/lib/learn/course";
import type { Entry } from "@/lib/learn/progress";
import {
	Sequence,
	Timed,
	targets,
	studyNote,
	type Outcome,
} from "@/lib/learn/trainer";
import { counted, meterOf, pulsesPerBar } from "@/lib/learn/meter";
import { click, voice } from "@/lib/music/sound";
import { ClickTrack } from "@/lib/music/clock";
import { offsetKey } from "@/lib/music/calibration";
import { note } from "@/lib/midi";
import { Guide } from "./guide";
import { Notation } from "./notation";
import { ppq } from "@/lib/practice/score";
import { useReportPosition, useReportScreen } from "@/components/tutor/screen";
import { useTr } from "@/components/locale";

// Narrow cells have no room for "Đô giữa (C4)".
const shortNote = (pitch: number) => (pitch === 60 ? "Đô4" : studyNote(pitch));

export function Drill({
	lesson,
	task,
	midi,
	last,
	record,
	onBusy,
}: {
	lesson: Lesson;
	task: Exercise;
	midi: ReturnType<typeof useMidi>;
	last?: Entry;
	onBusy: (busy: boolean) => void;
	record: (
		result: Pick<
			Entry,
			"source" | "hits" | "errors" | "bpm" | "hints" | "passed"
		>,
	) => void;
}) {
	const tr = useTr();
	const { selected, ports, id, choose, loading, connect, message } = midi;
	const piano = usePiano(selected, true);
	const { onPause, onInput, release } = piano;
	const [running, run] = useState(false);
	const [playing, demo] = useState(false);
	const [index, point] = useState(0);
	const [hint, toggle] = useState(!task.blind && (last?.hints ?? true));
	const [bpm, tempo] = useState(last?.bpm ?? task.bpm ?? 60);
	const [feedback, say] = useState(
		last && !last.passed ? "Lượt trước chưa đạt. Hãy thử lại." : "",
	);
	const cancel = useRef<() => void>(() => {});
	const timed = task.kind === "pulse";
	const busy = running || playing;
	const notes = targets(task);
	const metre = meterOf(task);
	const { pulse, lead } = metre;
	// Layout effect: a key pressed right after Start must already see the lock.
	useLayoutEffect(() => {
		onBusy(busy);
		return () => onBusy(false);
	}, [busy, onBusy]);
	useReportScreen({ busy: playing || (running && timed) });
	useReportPosition(() => ({
		tick:
			running && task.kind !== "pedal" ? Math.max(0, index) * pulse : undefined,
		keys: piano.state.held,
		said: feedback || undefined,
	}));
	const beats = task.pattern.map((pitch, i) => ({
		pitch,
		tick: i * pulse,
		keys: notes
			.filter((n) => n.tick >= i * pulse && n.tick < (i + 1) * pulse)
			.map((n) => n.pitch),
	}));
	const pedal = task.kind === "pedal" || lesson.id === "12";
	useEffect(() => {
		function interrupt() {
			cancel.current();
			onInput.current = null;
			run(false);
			demo(false);
			point(0);
			say("Lượt tập đã dừng. Nhả phím rồi bắt đầu lại.");
		}
		onPause.current = interrupt;
		return () => {
			cancel.current();
			onInput.current = null;
			onPause.current = null;
		};
	}, [onPause, onInput]);
	useEffect(() => {
		if (busy && selected !== source.current) onPause.current?.();
	}, [busy, selected, onPause]);
	const source = useRef(selected);
	function stop() {
		cancel.current();
		cancel.current = () => {};
		onInput.current = null;
		run(false);
		demo(false);
		point(0);
		release();
	}
	function sample() {
		const ctx = piano.audioContext();
		if (!ctx) return;
		source.current = selected;
		demo(true);
		say("Đang phát mẫu");
		const start = ctx.currentTime + 0.06;
		const duration = (60 / bpm) * (ppq / pulse);
		const stops: ((cut?: boolean) => void)[] = notes.map((n) =>
			voice(
				ctx,
				n.pitch,
				88,
				start + (n.tick / ppq) * duration,
				start + (n.end / ppq) * duration - 0.04,
			),
		);
		if (task.meter)
			for (const i of task.pattern.keys())
				stops.push(
					click(ctx, start + (i * 60) / bpm, i % pulsesPerBar(metre) === 0),
				);
		const timer = setTimeout(
			() => {
				demo(false);
				say("Đến lượt bạn.");
			},
			((task.pattern.length * 60) / bpm) * 1000 + 100,
		);
		cancel.current = () => {
			clearTimeout(timer);
			for (const off of stops) off(true);
		};
	}
	function begin() {
		stop();
		source.current = selected;
		run(true);
		say("Mời bạn chơi.");
		function finish(result: Outcome, text: string) {
			stop();
			if (!result.passed) say(`${text} ${lesson.fix}`);
			record({
				...result,
				source: selected ? "midi" : "touch",
				bpm: timed ? bpm : null,
				hints: hint,
			});
		}
		if (!timed) {
			const seq = new Sequence(task);
			onInput.current = (e) => {
				const result = seq.input(e);
				if (typeof result === "string") {
					if (result) say(result);
					if (task.blind && seq.errors) {
						finish(
							{ passed: false, hits: seq.index, errors: seq.errors },
							result,
						);
						return;
					}
					if (task.kind !== "pedal") point(seq.index);
				} else finish(result, "Thứ tự pedal chưa đúng.");
			};
			return;
		}
		const audio = piano.audioContext();
		if (!audio) {
			run(false);
			return;
		}
		let offset = 0;
		try {
			offset =
				Number(localStorage.getItem(offsetKey(selected?.id ?? "touch"))) || 0;
		} catch {}
		const test = new Timed(task, bpm);
		let zero: number | undefined;
		let alive = true;
		point(-lead);
		const track = new ClickTrack(audio, (p) => {
			if (!alive) return;
			zero = p.time - (p.index * 60) / bpm;
			if (p.index < 0) {
				say(`Đếm vào · ${p.index + lead + 1} / ${lead}`);
				return;
			}
			test.beat(p.index);
			if (p.index >= task.pattern.length) {
				queueMicrotask(() => {
					if (alive) finish(test.finish(), "Chưa khớp đủ phách.");
				});
				return;
			}
			point(p.index);
			if (p.index === 0) say("Bắt đầu chơi");
		});
		track.bpm = bpm;
		track.meter = pulsesPerBar(metre);
		track.lead = lead;
		onInput.current = (e) => {
			if (zero === undefined) return;
			const reply = test.input(e, (audio.currentTime - zero) * 1000 - offset);
			if (reply && !task.blind) say(reply);
		};
		cancel.current = () => {
			alive = false;
			track.stop();
		};
		track.start(true);
	}
	const paused = piano.paused;
	const marks = !hint
		? []
		: lesson.id === "07"
			? [61, 63]
			: (beats[Math.max(index, 0)]?.keys ?? []);
	return (
		<section className="drill">
			<div className="row">
				<h2>{tr(task.prompt)}</h2>
				<span className="source">
					{selected ? tr("Đã kết nối MIDI") : tr("Đàn mô phỏng")}
				</span>
			</div>
			<p className="criterion">{tr(task.criterion)}</p>
			<div className="row tools">
				<div className="flex flex-wrap items-center gap-2">
					{busy ? (
						<Button
							onClick={() => {
								stop();
								say("Đã dừng. Bạn có thể bắt đầu lại.");
							}}
						>
							<Square size={16} />
							{tr("Dừng")}
						</Button>
					) : (
						<Button disabled={paused || loading} onClick={begin}>
							<Play size={16} />
							{feedback ? tr("Thử lại") : tr("Bắt đầu")}
						</Button>
					)}
					<Guide
						lesson={lesson}
						task={task}
						piano={piano}
						disabled={busy || paused || loading}
					/>
					{!task.blind && !pedal && (
						<Button
							variant="outline"
							onClick={sample}
							disabled={busy || paused}
						>
							<Volume2 size={17} />
							{tr("Nghe mẫu")}
						</Button>
					)}
					{!selected ? (
						<Button
							variant="outline"
							disabled={busy || loading}
							onClick={connect}
						>
							<Cable size={16} />
							{tr("Kết nối đàn")}
						</Button>
					) : (
						<div className="max-w-48">
							<Select value={id} onValueChange={choose} disabled={busy}>
								<SelectTrigger size="sm" aria-label={tr("Cổng đàn")}>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{ports.map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{p.name || p.id}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-4">
					{timed && (
						<div className="option">
							<Slider
								aria-label={tr("Tốc độ bài tập")}
								className="w-24"
								min={40}
								max={80}
								step={5}
								disabled={busy}
								value={[bpm]}
								onValueChange={([v]) => tempo(v)}
							/>
							{bpm} BPM
						</div>
					)}
					{!task.blind && (
						<div className="option">
							<label htmlFor="guide">{tr("Chỉ phím")}</label>
							<Switch
								id="guide"
								disabled={busy}
								checked={hint}
								onCheckedChange={toggle}
							/>
						</div>
					)}
					<div className="option">
						<label htmlFor="monitor">{tr("Tiếng web")}</label>
						<Switch
							id="monitor"
							disabled={paused}
							checked={piano.listening}
							onCheckedChange={piano.toggleMonitor}
						/>
					</div>
				</div>
			</div>
			{last && !last.passed && !busy && (
				<p className="text-sm text-muted">
					{tr(
						`Bạn có thể mở Hướng dẫn → Gia sư để ${
							task.kind === "pedal"
								? "tập riêng từng thao tác pedal."
								: "nghe chậm và thử lại từng nhóm phím."
						}`,
					)}
				</p>
			)}
			{message && <p role="alert">{tr(message)}</p>}
			{piano.error && <p role="alert">{tr(piano.error)}</p>}
			{paused && (
				<Button variant="outline" onClick={piano.resume}>
					{tr("Tiếp tục nhận phím")}
				</Button>
			)}
			{Number(lesson.id) > 24 && <Notation task={task} />}
			{(hint || (timed && Number(lesson.id) <= 24)) && (
				<div className="sequence">
					{beats.map(({ pitch, tick, keys }, i) => (
						<span
							key={tick}
							data-counted={task.meter ? true : undefined}
							data-current={i === index && running && !task.blind}
						>
							{task.meter
								? counted(notes, i, metre).map(({ count, note: n, held }) => (
										<b key={count} className={n && "text-right-hand"}>
											<small>{count}</small>
											{tr(n ? shortNote(n.pitch) : held ? "Giữ" : "Nghỉ")}{" "}
										</b>
									))
								: pitch <= 0
									? pitch === 0
										? tr("Nghỉ")
										: tr("Giữ")
									: keys.map((k) => (
											<b
												key={k}
												className={
													k < 60 ? "text-left-hand" : "text-right-hand"
												}
											>
												{tr(k < 60 ? "T" : "P")} {tr(studyNote(k))}{" "}
											</b>
										))}
						</span>
					))}
				</div>
			)}
			<Keyboard
				key={piano.generation}
				state={piano.state}
				zoom={notes.every((n) => n.pitch >= 48 && n.pitch <= 72)}
				play={piano.touch}
				painted={piano.painted}
				markers={marks}
				hideLabels={!hint}
			/>
			<div className="row response">
				<p role="status">
					{tr(feedback) ||
						(timed
							? tr(`Nghe ${lead} phách đếm vào trước khi chơi.`)
							: tr("Nhấn Bắt đầu trước khi chơi."))}
				</p>
				{pedal && !selected ? (
					<Button
						variant="outline"
						aria-pressed={piano.state.pedal}
						onClick={() =>
							piano.touch?.([176, 64, piano.state.pedal ? 0 : 127])
						}
					>
						{piano.state.pedal ? tr("Nhả pedal") : tr("Đạp pedal")}
					</Button>
				) : (
					<span>
						{piano.state.held.map((n) => tr(note(n))).join(" · ") ||
							(piano.state.pedal ? tr("Đang đạp pedal") : tr("Đã nhả phím"))}
					</span>
				)}
			</div>
		</section>
	);
}
