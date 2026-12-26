"use client";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, Play, RotateCcw, Scissors, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetClose } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { Keyboard } from "@/components/piano/keyboard";
import type { usePiano } from "@/components/piano/use-piano";
import { LivePanel } from "@/components/tutor/live-panel";
import {
	Trial,
	actions,
	groups,
	parseAction,
	sampleRange,
	sampleKeys,
	section,
	type Action,
	type LessonContext,
} from "@/lib/tutor/lesson";
import type { Exercise, Lesson } from "@/lib/learn/course";
import { studyNote } from "@/lib/learn/trainer";
import { voice } from "@/lib/music/sound";
import { ppq } from "@/lib/practice/score";
import { CoachContext } from "./coach-context";
import { Diagram } from "./diagram";
import { Narration } from "./narration";

type Props = {
	lesson: Lesson;
	task: Exercise;
	piano: ReturnType<typeof usePiano>;
};
function Conversation({
	context,
	apply,
}: {
	context: LessonContext;
	apply?: (a: Action) => void;
}) {
	const { partition, disabled } = useContext(CoachContext);
	const [line, setLine] = useState("");
	const action = parseAction(line);
	const box = useRef<HTMLDivElement>(null);
	useEffect(() => {
		box.current?.scrollIntoView({ block: action ? "end" : "nearest" });
	}, [action]);
	return (
		<div ref={box} className="grid gap-3 rounded-xl border border-border p-4">
			{apply && !disabled && (
				<p className="text-sm">
					Hỏi về bài này hoặc nói riêng một lệnh “nghe mẫu”, “nghe chậm”, “chia
					nhỏ”, “chỉ phím”, “tập lại”.
				</p>
			)}
			<LivePanel
				partition={partition}
				disabled={disabled}
				lessonContext={context}
				transcript={apply ? setLine : undefined}
			/>
			{apply && action && (
				<div className="flex flex-wrap items-center gap-2">
					<Button
						onClick={() => {
							setLine("");
							apply(action);
						}}
					>
						Xác nhận · {actions[action]}
					</Button>
					<Button variant="outline" onClick={() => setLine("")}>
						Bỏ qua
					</Button>
				</div>
			)}
		</div>
	);
}

export function LessonCoach({ lesson, task, piano }: Props) {
	const [chat, showChat] = useState(false);
	const step = lesson.exercises[0] === task ? 1 : 2;
	const context = { lesson: lesson.id, step, group: 0, errors: 0 };
	if (task.kind === "self")
		return (
			<div className="grid gap-4">
				<p className="text-primary">Tự quan sát · Bài tập {step}</p>
				<p>{task.prompt}</p>
				<div className="mx-auto w-full max-w-xs">
					<Diagram lesson={lesson} />
				</div>
				<p>{task.criterion}</p>
				<p className="text-muted">{lesson.fix}</p>
				{!chat && (
					<Narration text={`${task.prompt} ${task.criterion} ${lesson.fix}`} />
				)}
				<Button
					variant="outline"
					aria-expanded={chat}
					onClick={() => showChat(!chat)}
				>
					{chat ? "Đóng Live" : "Hỏi Gemini Live"}
				</Button>
				{chat && <Conversation context={context} />}
				<SheetClose asChild>
					<Button>Về bài học</Button>
				</SheetClose>
			</div>
		);
	return <Rehearsal lesson={lesson} task={task} piano={piano} />;
}

function Rehearsal({ lesson, task, piano }: Props) {
	const steps = useMemo(() => groups(task), [task]);
	const pedal = task.kind === "pedal";
	const [trial, replace] = useState(() => new Trial(steps, pedal));
	const [state, update] = useState({ index: 0, errors: 0, feedback: "" });
	const [demo, play] = useState<{ index: number; keys: number[] } | null>(null);
	const [chat, showChat] = useState(false);
	const [idle, setIdle] = useState(false);
	const [hint, highlight] = useState(true);
	const [tour, showTour] = useState(false);
	const [listened, heard] = useState(false);
	const [speed, setSpeed] = useState(60);
	const cancel = useRef(() => {});
	const { onInput, release, paused } = piano;
	const playing = demo !== null;
	const done = state.index === trial.end;
	const index = demo?.index ?? Math.min(state.index, trial.end - 1);
	const current = steps[index];
	const short = trial.end - trial.start < steps.length;
	const help = !done && !playing && !paused && (idle || state.errors >= 2);
	const focus = tour
		? done && !playing
			? "return"
			: playing || listened || pedal || state.index > trial.start
				? "keys"
				: help && steps.length > 2
					? "split"
					: "slow"
		: "";
	const guide =
		focus === "return"
			? "Chọn Về bài học rồi tự chơi lại."
			: focus === "split"
				? "Nhấn Chia nhỏ để tách hai nhóm quanh chỗ vấp."
				: focus === "slow"
					? "Nhấn Nghe chậm để xem từng phím trước khi chơi."
					: playing
						? "Quan sát chấm trên phím di chuyển theo âm mẫu."
						: pedal
							? current.cue
							: "Nhấn rồi thả phím có chấm. Nếu có nhiều chấm, nhấn các phím cùng lúc.";
	const context = {
		lesson: lesson.id,
		step: lesson.exercises[0] === task ? 1 : 2,
		group: index,
		errors: Math.min(99, state.errors),
	};
	useEffect(() => {
		if (playing || done || paused) return;
		onInput.current = (e) => {
			trial.input(e);
			update({
				index: trial.index,
				errors: trial.errors,
				feedback: trial.feedback,
			});
		};
		return () => {
			onInput.current = null;
		};
	}, [trial, done, playing, paused, onInput]);
	useEffect(() => {
		setIdle(false);
		if (playing || state.index === trial.end || paused || chat) return;
		const timer = setTimeout(() => setIdle(true), 12000);
		return () => clearTimeout(timer);
	}, [playing, trial.end, paused, chat, state]);
	useEffect(
		() => () => {
			cancel.current();
			release();
		},
		[release],
	);
	useEffect(() => {
		if (paused) {
			cancel.current();
			play(null);
			showChat(false);
		}
	}, [paused]);
	function reset(start = 0, end = steps.length) {
		cancel.current();
		play(null);
		release();
		replace(new Trial(steps, pedal, start, end));
		update({ index: start, errors: 0, feedback: "" });
		highlight(true);
		heard(false);
	}
	function sample(bpm: number) {
		if (piano.state.held.length) {
			update({ ...state, feedback: "Nhả hết phím trước khi nghe mẫu." });
			return;
		}
		const ctx = piano.audioContext();
		if (!ctx) return;
		const { first, stop, notes } = sampleRange(
			task,
			steps,
			trial.start,
			trial.end,
		);
		const start = ctx.currentTime + 0.08;
		const time = (tick: number) => start + ((tick - first) * 60) / (bpm * ppq);
		showChat(false);
		setSpeed(bpm);
		heard(true);
		play({ index: trial.start, keys: [] });
		const stops = notes.map((n) =>
			voice(
				ctx,
				n.pitch,
				86,
				time(n.tick),
				time(Math.min(stop, n.end)) - 0.025,
			),
		);
		let frame = 0,
			lastTick = -1;
		const paint = () => {
			const now = ctx.currentTime;
			if (now >= time(stop)) {
				play(null);
				cancel.current = () => {};
				return;
			}
			const tick = first + Math.floor(((now - start) * bpm * ppq) / 60);
			if (
				(tick >= first &&
					notes.some(
						(n) =>
							(n.tick > lastTick && n.tick <= tick) ||
							(n.end > lastTick && n.end <= tick),
					)) ||
				(lastTick === -1 && tick >= first)
			) {
				const active = steps.findLastIndex((s) => s.tick <= tick);
				play({
					index: Math.max(trial.start, active),
					keys: sampleKeys(notes, tick),
				});
			}
			if (tick >= first) lastTick = tick;
			frame = requestAnimationFrame(paint);
		};
		frame = requestAnimationFrame(paint);
		cancel.current = () => {
			cancelAnimationFrame(frame);
			for (const off of stops) off(true);
			cancel.current = () => {};
		};
	}
	function apply(a: Action) {
		if (paused || playing) return;
		if (a === "hint") {
			highlight(true);
			showChat(false);
			return;
		}
		if (a === "again") {
			showChat(false);
			reset();
			return;
		}
		if (a === "split") {
			showChat(false);
			const { start, end } = section(steps.length, index);
			reset(start, end);
			return;
		}
		sample(a === "slow" ? 40 : 60);
	}
	const cue = demo
		? demo.keys.length
			? current.cue
			: "Nghỉ · Tiếp tục đếm"
		: done
			? "Bạn đã hoàn thành lượt thử."
			: hint || pedal
				? current.cue
				: "Tự tìm nhóm phím tiếp theo";
	const assist =
		piano.touch && !done && !playing && (pedal || current.keys.length > 1);
	const held = piano.state.held;
	function toggleKey(key: number) {
		piano.touch?.([held.includes(key) ? 128 : 144, key, 88]);
	}
	const feedback = playing
		? `Đang phát mẫu · ${speed} BPM`
		: state.feedback ||
			(pedal
				? "Làm theo từng bước trên bàn phím và pedal."
				: hint
					? "Chơi theo dấu chấm. Thả hết phím để sang nhóm tiếp theo."
					: "Tự tìm nốt. Chọn Chỉ phím nếu cần gợi ý.");
	return (
		<div className="coach grid min-w-0 gap-2 sm:gap-3">
			<div className="flex flex-wrap justify-between gap-1 text-sm text-muted">
				<span>
					{piano.touch ? "Đàn mô phỏng" : paused ? "Đã tạm dừng" : "Đàn MIDI"} ·{" "}
					{pedal ? "Pedal phải" : "Tập từng nhóm"}
				</span>
				<span className="text-primary">
					{short ? `Đoạn ${trial.start + 1}–${trial.end} · ` : ""}Bước{" "}
					{index + 1} / {steps.length}
				</span>
			</div>
			<Progress
				aria-label="Tiến độ tập thử"
				value={
					(100 * ((done && !playing ? trial.end : index) - trial.start)) /
					(trial.end - trial.start)
				}
			/>
			{tour && (
				<div className="flex items-center justify-between gap-2 border-l-2 border-primary pl-3 text-sm">
					<p aria-live="polite">{guide}</p>
					<Button
						className="shrink-0"
						variant="ghost"
						onClick={() => showTour(false)}
					>
						Kết thúc chỉ dẫn
					</Button>
				</div>
			)}
			<div
				data-focus={focus === "keys"}
				className="grid min-w-0 gap-2 rounded-xl border border-border bg-card p-3 sm:p-4"
			>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="font-serif text-lg sm:text-xl" aria-live="polite">
						{cue}
					</h3>
					{current.finger && (demo ? demo.keys.length > 0 : !done && hint) && (
						<ol className="flex gap-1" aria-label="Số ngón gợi ý">
							{[1, 2, 3, 4, 5].map((n) => (
								<li
									key={n}
									aria-current={n === current.finger ? "step" : undefined}
									className="grid size-8 place-items-center rounded-full border border-border text-sm text-muted aria-[current=step]:bg-primary aria-[current=step]:text-background"
								>
									{n}
								</li>
							))}
						</ol>
					)}
				</div>
				<Keyboard
					key={piano.generation}
					state={piano.state}
					zoom={steps.every((s) => s.keys.every((k) => k >= 48 && k <= 72))}
					painted={piano.painted}
					markers={demo?.keys ?? (!done && hint ? current.keys : [])}
					hideLabels={!playing && !hint}
					label={
						playing
							? "Đàn minh họa âm mẫu"
							: done
								? "Đàn đã kết thúc lượt thử"
								: paused
									? "Đàn tạm dừng"
									: undefined
					}
					play={!playing && !done ? piano.touch : undefined}
				/>
				<p role="status" className={done ? "text-success" : "text-primary"}>
					{feedback}
				</p>
				{assist && (
					<div className="grid gap-2">
						<p className="text-sm text-muted">
							{pedal
								? "Dùng chuột để giữ Đô trong lúc đạp pedal."
								: "Dùng chuột? Chọn từng nốt để giữ, sau đó nhả cả hợp âm."}
						</p>
						<div className="flex flex-wrap gap-2">
							{(pedal ? [60] : current.keys).map((k, i) => (
								<Button
									key={k}
									variant={held.includes(k) ? "default" : "outline"}
									aria-pressed={held.includes(k)}
									onClick={() => toggleKey(k)}
								>
									{held.includes(k) ? "Nhả" : "Giữ"}{" "}
									{hint || pedal ? studyNote(k) : `nốt ${i + 1}`}
								</Button>
							))}
							{!pedal && (
								<Button
									disabled={!held.length}
									onClick={() => {
										for (const k of held) piano.touch?.([128, k, 0]);
									}}
								>
									Nhả hợp âm
								</Button>
							)}
						</div>
					</div>
				)}
				{pedal && piano.touch && !done && (
					<Button
						onClick={() =>
							piano.touch?.([176, 64, piano.state.pedal ? 0 : 127])
						}
					>
						{piano.state.pedal ? "Nhả pedal" : "Đạp pedal"}
					</Button>
				)}
			</div>
			{help && (
				<div className="border-l-2 border-primary pl-3 text-sm leading-6">
					<strong>
						{state.errors >= 2 ? "Mình thử cách khác nhé." : "Bạn cần gợi ý?"}
					</strong>{" "}
					{lesson.fix}{" "}
					{!pedal &&
						(steps.length > 2
							? "Thử Chia nhỏ để tập hai nhóm gần chỗ này."
							: "Thử Nghe chậm trước khi chơi lại.")}
				</div>
			)}
			{task.kind === "pulse" && !done && (
				<p className="text-sm text-muted">
					Tập đúng phím trước. Nghe mẫu để biết lúc giữ và nghỉ. Nhịp được chấm
					trong bài chính.
				</p>
			)}
			{piano.error && <p role="alert">{piano.error}</p>}
			<div className="flex flex-wrap items-center gap-2">
				{paused ? (
					<Button
						onClick={() => {
							reset();
							piano.resume();
						}}
					>
						Tiếp tục nhận phím
					</Button>
				) : playing ? (
					<Button
						onClick={() => {
							cancel.current();
							play(null);
						}}
					>
						<Square size={16} />
						Dừng mẫu
					</Button>
				) : (
					<>
						{!pedal && (
							<>
								<Button
									variant={help ? "outline" : "default"}
									onClick={() => apply("sample")}
								>
									<Play size={16} />
									Nghe mẫu
								</Button>
								<Button
									variant={help ? "default" : "outline"}
									data-focus={focus === "slow"}
									onClick={() => apply("slow")}
								>
									Nghe chậm
								</Button>
								{steps.length > 2 && (
									<Button
										variant="outline"
										data-focus={focus === "split"}
										onClick={() => apply("split")}
									>
										<Scissors size={16} />
										Chia nhỏ
									</Button>
								)}
							</>
						)}
						<Button
							variant="outline"
							onClick={() => reset(trial.start, trial.end)}
						>
							<RotateCcw size={16} />
							{short ? "Lặp đoạn" : "Tập lại"}
						</Button>
						{short && (
							<Button variant="outline" onClick={() => reset()}>
								Cả bài
							</Button>
						)}
						{!done && (
							<Button
								variant="ghost"
								aria-pressed={hint}
								onClick={() => {
									showTour(false);
									highlight(!hint);
								}}
							>
								{hint ? "Ẩn chỉ phím" : "Chỉ phím"}
							</Button>
						)}
					</>
				)}
				<SheetClose asChild>
					<Button
						data-focus={focus === "return"}
						variant={done ? "default" : "ghost"}
					>
						Về bài học
					</Button>
				</SheetClose>
			</div>
			{!playing && !paused && (
				<>
					<div className="flex flex-wrap items-center justify-between gap-2">
						{!chat && !tour && (
							<Button
								variant="ghost"
								className="px-1"
								onClick={() => {
									highlight(true);
									showTour(true);
								}}
							>
								Chỉ cách tập
							</Button>
						)}
						{!chat && (
							<Narration
								text={`${tour ? guide : ""} ${cue} ${state.feedback} ${help ? lesson.fix : ""}`}
							/>
						)}
						<Button
							variant="outline"
							aria-expanded={chat}
							onClick={() => {
								showTour(false);
								showChat(!chat);
							}}
						>
							<AudioLines size={17} />
							{chat ? "Đóng Live" : "Hỏi Gemini Live"}
						</Button>
					</div>
					{chat && (
						<Conversation context={context} apply={pedal ? undefined : apply} />
					)}
				</>
			)}
		</div>
	);
}
