"use client";
import { AudioLines, Play, RotateCcw, Scissors, Square } from "lucide-react";
import {
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Keyboard } from "@/components/piano/keyboard";
import type { usePiano } from "@/components/piano/use-piano";
import { type LiveGuide, LivePanel } from "@/components/tutor/live-panel";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SheetClose } from "@/components/ui/sheet";
import type { Exercise, Lesson } from "@/lib/learn/course";
import { studyNote } from "@/lib/learn/trainer";
import { meterOf, pulsesPerBar } from "@/lib/learn/meter";
import { click, voice } from "@/lib/music/sound";
import {
	groups,
	type LessonContext,
	sampleKeys,
	sampleRange,
	section,
	Trial,
} from "@/lib/tutor/lesson";
import type { LiveHandle, RunTool } from "@/lib/tutor/live";
import {
	describe,
	type Proposal,
	parseCall,
	type Target,
	type ToolResult,
	targets,
} from "@/lib/tutor/live-tools";
import { CoachContext } from "./coach-context";
import { useReportPosition, useReportScreen } from "@/components/tutor/screen";
import { Diagram } from "./diagram";
import { Narration } from "./narration";
import { useTr } from "@/components/locale";

type Props = {
	lesson: Lesson;
	task: Exercise;
	piano: ReturnType<typeof usePiano>;
};
function Conversation({
	context,
	guide,
	children,
}: {
	context: LessonContext;
	guide?: LiveGuide;
	children?: ReactNode;
}) {
	const { partition, disabled } = useContext(CoachContext);
	const box = useRef<HTMLDivElement>(null);
	useEffect(() => {
		box.current?.scrollIntoView({ block: "nearest" });
	}, []);
	return (
		<div ref={box} className="grid gap-3 rounded-xl border border-border p-4">
			<LivePanel
				partition={partition}
				disabled={disabled}
				lessonContext={context}
				guide={guide}
				launch={1}
			/>
			{children}
		</div>
	);
}

export function LessonCoach({ lesson, task, piano }: Props) {
	const tr = useTr();
	const [chat, showChat] = useState(false);
	const step = lesson.exercises[0] === task ? 1 : 2;
	const context = { lesson: lesson.id, step, group: 0, errors: 0 };
	if (task.kind === "self")
		return (
			<div className="grid gap-4">
				<p className="text-primary">{tr(`Tự quan sát · Bài tập ${step}`)}</p>
				<p>{tr(task.prompt)}</p>
				<div className="mx-auto w-full max-w-xs">
					<Diagram lesson={lesson} />
				</div>
				<p>{tr(task.criterion)}</p>
				<p className="text-muted">{tr(lesson.fix)}</p>
				{!chat && (
					<Narration
						text={`${tr(task.prompt)} ${tr(task.criterion)} ${tr(lesson.fix)}`}
					/>
				)}
				<Button
					variant="outline"
					aria-expanded={chat}
					onClick={() => showChat(!chat)}
				>
					{chat ? tr("Đóng Live") : tr("Hỏi Gemini Live")}
				</Button>
				{chat && <Conversation context={context} />}
				<SheetClose asChild>
					<Button>{tr("Về bài học")}</Button>
				</SheetClose>
			</div>
		);
	return <Rehearsal lesson={lesson} task={task} piano={piano} />;
}

function Rehearsal({ lesson, task, piano }: Props) {
	const tr = useTr();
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
	const [point, pointAt] = useState<Target | null>(null);
	const [proposal, propose] = useState<Proposal | null>(null);
	const root = useRef<HTMLDivElement>(null);
	const live = useRef<LiveHandle | null>(null);
	const tellTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const cancel = useRef(() => {});
	const { onInput, release, paused } = piano;
	const playing = demo !== null;
	useReportScreen({ busy: playing });
	const done = state.index === trial.end;
	const index = demo?.index ?? Math.min(state.index, trial.end - 1);
	const current = steps[index];
	const short = trial.end - trial.start < steps.length;
	const help = !done && !playing && !paused && (idle || state.errors >= 2);
	const tourFocus = tour
		? done && !playing
			? "return"
			: playing || listened || pedal || state.index > trial.start
				? "keys"
				: help && steps.length > 2
					? "split"
					: "slow"
		: "";
	const focus = point ?? tourFocus;
	const guide =
		tourFocus === "return"
			? "Chọn Về bài học rồi tự chơi lại."
			: tourFocus === "split"
				? "Nhấn Chia nhỏ để tách hai nhóm quanh chỗ vấp."
				: tourFocus === "slow"
					? "Nhấn Nghe chậm để xem từng phím trước khi chơi."
					: playing
						? "Quan sát chấm trên phím di chuyển theo âm mẫu."
						: pedal
							? current.cue
							: "Nhấn rồi thả phím có chấm. Nếu có nhiều chấm, nhấn các phím cùng lúc.";
	useReportPosition(() => ({
		tick: current.tick,
		keys: piano.state.held,
		said: state.feedback || undefined,
	}));
	const context = {
		lesson: lesson.id,
		step: lesson.exercises[0] === task ? 1 : 2,
		group: index,
		errors: Math.min(99, state.errors),
	};
	const attach = useCallback((handle: LiveHandle | null) => {
		live.current = handle;
		if (!handle) {
			clearTimeout(tellTimer.current);
			pointAt(null);
			propose(null);
		}
	}, []);
	// Fast playing is summarized once instead of interrupting Gemini on each key.
	const tell = useCallback((now: Trial, note = "", delay = 900) => {
		clearTimeout(tellTimer.current);
		if (!live.current) return;
		tellTimer.current = setTimeout(
			() => live.current?.say(describe(now, note)),
			delay,
		);
	}, []);
	useEffect(() => {
		if (point)
			root.current
				?.querySelector('[data-focus="true"]')
				?.scrollIntoView({ block: "nearest" });
	}, [point]);
	useEffect(() => {
		if (playing || done || paused) return;
		onInput.current = (e) => {
			const { index, errors } = trial;
			trial.input(e);
			if (trial.index !== index || trial.errors !== errors) tell(trial);
			update({
				index: trial.index,
				errors: trial.errors,
				feedback: trial.feedback,
			});
		};
		return () => {
			onInput.current = null;
		};
	}, [trial, done, playing, paused, onInput, tell]);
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
		pointAt(null);
		propose(null);
		const fresh = new Trial(steps, pedal, start, end);
		replace(fresh);
		update({ index: start, errors: 0, feedback: "" });
		highlight(true);
		heard(false);
		return fresh;
	}
	function sample(bpm: number): Promise<string> | null {
		if (paused || playing) return null;
		if (piano.state.held.length) {
			update({ ...state, feedback: "Nhả hết phím trước khi nghe mẫu." });
			return null;
		}
		const ctx = piano.audioContext();
		if (!ctx) return null;
		const { first, stop, notes } = sampleRange(
			task,
			steps,
			trial.start,
			trial.end,
		);
		const { pulse } = meterOf(task);
		const start = ctx.currentTime + 0.08;
		const time = (tick: number) =>
			start + ((tick - first) * 60) / (bpm * pulse);
		clearTimeout(tellTimer.current);
		pointAt(null);
		propose(null);
		const { promise, resolve } = Promise.withResolvers<string>();
		setSpeed(bpm);
		heard(true);
		play({ index: trial.start, keys: [] });
		const stops: ((cut?: boolean) => void)[] = notes.map((n) =>
			voice(
				ctx,
				n.pitch,
				86,
				time(n.tick),
				time(Math.min(stop, n.end)) - 0.025,
			),
		);
		if (task.meter)
			for (let at = Math.ceil(first / pulse) * pulse; at < stop; at += pulse)
				stops.push(
					click(
						ctx,
						time(at),
						(at / pulse) % pulsesPerBar(meterOf(task)) === 0,
					),
				);
		let frame = 0,
			lastTick = -1;
		const paint = () => {
			const now = ctx.currentTime;
			if (now >= time(stop)) {
				play(null);
				cancel.current = () => {};
				resolve("Mẫu đã phát xong. Đến lượt người học.");
				return;
			}
			const tick = first + Math.floor(((now - start) * bpm * pulse) / 60);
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
			resolve("Mẫu đã dừng sớm.");
		};
		return promise;
	}
	function listen(bpm: number) {
		void sample(bpm)?.then((note) => tell(trial, note, 0));
	}
	function restart(kind: Proposal | "all") {
		const range =
			kind === "split"
				? section(steps.length, index)
				: kind === "again"
					? trial
					: { start: 0, end: steps.length };
		const fresh = reset(range.start, range.end);
		tell(
			fresh,
			kind === "split"
				? "Người học vừa chia nhỏ đoạn."
				: "Người học vừa tập lại từ đầu đoạn.",
			0,
		);
	}
	const splittable = !pedal && steps.length > 2;
	function show(target: Target): ToolResult {
		const hidden =
			(target === "keys" && done) ||
			(pedal && (target === "sample" || target === "slow")) ||
			(target === "split" && !splittable);
		if (hidden)
			return {
				ok: false,
				message: `Hiện không có ${tr(targets[target])} trên màn hình.`,
			};
		if (target === "keys") highlight(true);
		showTour(false);
		pointAt(target);
		return { ok: true, message: `Đã làm nổi ${tr(targets[target])}.` };
	}
	const execute: RunTool = async (name, args, spoken) => {
		const call = parseCall(name, args);
		if (!call) return { ok: false, message: "Công cụ không hợp lệ." };
		if (paused || playing)
			return { ok: false, message: "Đang phát mẫu hoặc tạm dừng. Hãy chờ." };
		if (call.name === "point_at") return show(call.target);
		if (call.name === "propose") {
			if (call.action === "split" && !splittable)
				return { ok: false, message: "Đoạn này đã đủ ngắn để tập." };
			propose(call.action);
			return {
				ok: true,
				message: `Đã hiện nút Đồng ý · ${tr(targets[call.action])}. Chờ người học nhấn.`,
			};
		}
		if (pedal) return { ok: false, message: "Bài pedal không có âm mẫu." };
		await spoken();
		const finished = latest.current.sample(call.bpm);
		return finished
			? { ok: true, message: await finished }
			: { ok: false, message: "Nhắc người học nhả hết phím rồi thử lại." };
	};
	// A tool can run long after the render that opened the session.
	const latest = useRef({ execute, sample });
	useEffect(() => {
		latest.current = { execute, sample };
	});
	const runTool = useCallback<RunTool>(
		(...call) => latest.current.execute(...call),
		[],
	);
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
		<div ref={root} className="coach grid min-w-0 gap-2 sm:gap-3">
			<div className="flex flex-wrap justify-between gap-1 text-sm text-muted">
				<span>
					{piano.touch
						? tr("Đàn mô phỏng")
						: paused
							? tr("Đã tạm dừng")
							: tr("Đàn MIDI")}{" "}
					· {pedal ? tr("Pedal phải") : tr("Tập từng nhóm")}
				</span>
				<span className="text-primary">
					{tr(
						`${short ? `Đoạn ${trial.start + 1}–${trial.end} · ` : ""}Bước ${index + 1} / ${steps.length}`,
					)}
				</span>
			</div>
			<Progress
				aria-label={tr("Tiến độ tập thử")}
				value={
					(100 * ((done && !playing ? trial.end : index) - trial.start)) /
					(trial.end - trial.start)
				}
			/>
			{tour && (
				<div className="flex items-center justify-between gap-2 border-l-2 border-primary pl-3 text-sm">
					<p aria-live="polite">{tr(guide)}</p>
					<Button
						className="shrink-0"
						variant="ghost"
						onClick={() => showTour(false)}
					>
						{tr("Kết thúc chỉ dẫn")}
					</Button>
				</div>
			)}
			<div
				data-focus={focus === "keys"}
				className="grid min-w-0 gap-2 rounded-xl border border-border bg-card p-3 sm:p-4"
			>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="font-serif text-lg sm:text-xl" aria-live="polite">
						{tr(cue)}
					</h3>
					{current.finger && (demo ? demo.keys.length > 0 : !done && hint) && (
						<ol className="flex gap-1" aria-label={tr("Số ngón gợi ý")}>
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
							? tr("Đàn minh họa âm mẫu")
							: done
								? tr("Đàn đã kết thúc lượt thử")
								: paused
									? tr("Đàn tạm dừng")
									: undefined
					}
					play={!playing && !done ? piano.touch : undefined}
				/>
				<p role="status" className={done ? "text-success" : "text-primary"}>
					{tr(feedback)}
				</p>
				{assist && (
					<div className="grid gap-2">
						<p className="text-sm text-muted">
							{pedal
								? tr("Dùng chuột để giữ Đô trong lúc đạp pedal.")
								: tr("Dùng chuột? Chọn từng nốt để giữ, sau đó nhả cả hợp âm.")}
						</p>
						<div className="flex flex-wrap gap-2">
							{(pedal ? [60] : current.keys).map((k, i) => (
								<Button
									key={k}
									variant={held.includes(k) ? "default" : "outline"}
									aria-pressed={held.includes(k)}
									onClick={() => toggleKey(k)}
								>
									{held.includes(k) ? tr("Nhả") : tr("Giữ")}{" "}
									{hint || pedal ? tr(studyNote(k)) : tr(`nốt ${i + 1}`)}
								</Button>
							))}
							{!pedal && (
								<Button
									disabled={!held.length}
									onClick={() => {
										for (const k of held) piano.touch?.([128, k, 0]);
									}}
								>
									{tr("Nhả hợp âm")}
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
						{piano.state.pedal ? tr("Nhả pedal") : tr("Đạp pedal")}
					</Button>
				)}
			</div>
			{help && (
				<div className="border-l-2 border-primary pl-3 text-sm leading-6">
					<strong>
						{state.errors >= 2
							? tr("Mình thử cách khác nhé.")
							: tr("Bạn cần gợi ý?")}
					</strong>{" "}
					{tr(lesson.fix)}{" "}
					{!pedal &&
						(steps.length > 2
							? tr("Thử Chia nhỏ để tập hai nhóm gần chỗ này.")
							: tr("Thử Nghe chậm trước khi chơi lại."))}
				</div>
			)}
			{task.kind === "pulse" && !done && (
				<p className="text-sm text-muted">
					{tr(
						"Tập đúng phím trước. Nghe mẫu để biết lúc giữ và nghỉ. Nhịp được chấm trong bài chính.",
					)}
				</p>
			)}
			{piano.error && <p role="alert">{tr(piano.error)}</p>}
			<div className="flex flex-wrap items-center gap-2">
				{paused ? (
					<Button
						onClick={() => {
							reset();
							piano.resume();
						}}
					>
						{tr("Tiếp tục nhận phím")}
					</Button>
				) : playing ? (
					<Button
						onClick={() => {
							cancel.current();
							play(null);
						}}
					>
						<Square size={16} />
						{tr("Dừng mẫu")}
					</Button>
				) : (
					<>
						{!pedal && (
							<>
								<Button
									variant={help ? "outline" : "default"}
									data-focus={focus === "sample"}
									onClick={() => listen(60)}
								>
									<Play size={16} />
									{tr("Nghe mẫu")}
								</Button>
								<Button
									variant={help ? "default" : "outline"}
									data-focus={focus === "slow"}
									onClick={() => listen(40)}
								>
									{tr("Nghe chậm")}
								</Button>
								{splittable && (
									<Button
										variant="outline"
										data-focus={focus === "split"}
										onClick={() => restart("split")}
									>
										<Scissors size={16} />
										{tr("Chia nhỏ")}
									</Button>
								)}
							</>
						)}
						<Button
							variant="outline"
							data-focus={focus === "again"}
							onClick={() => restart("again")}
						>
							<RotateCcw size={16} />
							{short ? tr("Lặp đoạn") : tr("Tập lại")}
						</Button>
						{short && (
							<Button variant="outline" onClick={() => restart("all")}>
								{tr("Cả bài")}
							</Button>
						)}
						{!done && (
							<Button
								variant="ghost"
								aria-pressed={hint}
								onClick={() => {
									showTour(false);
									pointAt(null);
									highlight(!hint);
								}}
							>
								{hint ? tr("Ẩn chỉ phím") : tr("Chỉ phím")}
							</Button>
						)}
					</>
				)}
				<SheetClose asChild>
					<Button
						data-focus={focus === "return"}
						variant={done ? "default" : "ghost"}
					>
						{tr("Về bài học")}
					</Button>
				</SheetClose>
			</div>
			{!paused && (
				<>
					{!playing && (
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
									{tr("Chỉ cách tập")}
								</Button>
							)}
							{!chat && (
								<Narration
									text={`${tour ? tr(guide) : ""} ${tr(cue)} ${tr(state.feedback)} ${help ? tr(lesson.fix) : ""}`}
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
								{chat ? tr("Đóng Live") : tr("Hướng dẫn cùng Live")}
							</Button>
						</div>
					)}
					{chat && (
						<Conversation
							context={context}
							guide={{
								opening: describe(
									trial,
									tr("Người học vừa mở Live. Dẫn ngay bước đầu tiên."),
								),
								tool: runTool,
								quiet: playing || held.length > 0,
								attach,
							}}
						>
							{proposal && !playing && (
								<div className="flex flex-wrap items-center gap-2">
									<Button onClick={() => restart(proposal)}>
										{tr(`Đồng ý · ${targets[proposal]}`)}
									</Button>
									<Button
										variant="ghost"
										onClick={() => {
											propose(null);
											tell(trial, "Người học bỏ qua đề nghị.", 0);
										}}
									>
										{tr("Bỏ qua")}
									</Button>
								</div>
							)}
						</Conversation>
					)}
				</>
			)}
		</div>
	);
}
