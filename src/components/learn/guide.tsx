"use client";
import { useEffect, useState } from "react";
import { CircleHelp, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
	SheetTrigger,
	SheetClose,
} from "@/components/ui/sheet";
import { Keyboard } from "@/components/piano/keyboard";
import { usePiano } from "@/components/piano/use-piano";
import type { Exercise, Lesson } from "@/lib/learn/course";
import { Sequence } from "@/lib/learn/trainer";

type Props = {
	lesson: Lesson;
	task?: Exercise;
	piano?: ReturnType<typeof usePiano>;
	disabled?: boolean;
};
export function Guide({ lesson, task, piano, disabled }: Props) {
	const [open, setOpen] = useState(false);
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<Button variant="outline" disabled={disabled}>
					<CircleHelp size={17} />
					Hướng dẫn
				</Button>
			</SheetTrigger>
			<SheetContent
				side="bottom"
				className="max-h-[95dvh] overflow-y-auto rounded-t-2xl border-border"
			>
				{open && (
					<div className="mx-auto grid w-full max-w-3xl gap-4 px-5 py-6 sm:p-8">
						<SheetTitle className="pr-10 font-serif text-2xl">
							{lesson.title}
						</SheetTitle>
						<SheetDescription>
							Bài {lesson.id} ·{" "}
							{task === lesson.exercises[1]
								? "Bài tập 2"
								: task
									? "Bài tập 1"
									: "Tìm hiểu"}{" "}
							· Không tính điểm
						</SheetDescription>
						{lesson.id === "05" || lesson.id === "06" ? (
							piano ? (
								<BlackKeys task={task ?? lesson.exercises[0]} piano={piano} />
							) : (
								<Preview task={task ?? lesson.exercises[0]} />
							)
						) : (
							<Walkthrough lesson={lesson} task={task} />
						)}
					</div>
				)}
			</SheetContent>
		</Sheet>
	);
}
function Preview({ task }: { task: Exercise }) {
	const piano = usePiano(undefined, true);
	return <BlackKeys task={task} piano={piano} />;
}

function Narration({ text }: { text: string }) {
	const [enabled, toggle] = useState(false);
	const [message, report] = useState("");
	useEffect(() => {
		if (!enabled) return;
		const synth = window.speechSynthesis;
		const voice = synth
			?.getVoices()
			.find((v) => v.localService && /^vi(-|_|$)/i.test(v.lang));
		if (!voice || !window.SpeechSynthesisUtterance) {
			report(
				"Chưa tìm thấy giọng Việt trên máy. Bạn có thể đọc từng bước bên trên.",
			);
			toggle(false);
			return;
		}
		const line = new SpeechSynthesisUtterance(text);
		line.voice = voice;
		line.lang = voice.lang;
		line.rate = 0.9;
		line.onerror = () => {
			report("Không đọc được hướng dẫn. Hãy kiểm tra giọng Việt trên máy.");
			toggle(false);
		};
		const stop = () => toggle(false);
		window.addEventListener("pagehide", stop);
		document.addEventListener("visibilitychange", stop);
		synth.speak(line);
		return () => {
			window.removeEventListener("pagehide", stop);
			document.removeEventListener("visibilitychange", stop);
			line.onerror = null;
			synth.cancel();
		};
	}, [enabled, text]);
	return (
		<div>
			<Button
				variant="ghost"
				className="px-1"
				aria-pressed={enabled}
				onClick={() => {
					report("");
					toggle(!enabled);
				}}
			>
				{enabled ? <VolumeX size={17} /> : <Volume2 size={17} />}
				{enabled ? "Tắt giọng đọc" : "Đọc từng bước"}
			</Button>
			{message && (
				<p role="status" className="text-sm text-muted">
					{message}
				</p>
			)}
		</div>
	);
}
function Step({
	index,
	total,
	title,
	text,
}: {
	index: number;
	total: number;
	title: string;
	text: string;
}) {
	return (
		<>
			<Progress
				aria-label="Tiến độ hướng dẫn"
				value={(100 * (index + 1)) / total}
			/>
			<div aria-live="polite" className="grid gap-2">
				<p className="text-sm font-medium text-primary">
					Bước {index + 1} / {total} · {title}
				</p>
				<p>{text}</p>
			</div>
			<Narration text={`${title}. ${text}`} />
		</>
	);
}
function Walkthrough({ lesson, task }: Props) {
	const [i, go] = useState(0);
	const action =
		task?.kind === "pulse"
			? "Chọn tốc độ chậm. Nhấn Bắt đầu, nghe đủ bốn tiếng đếm rồi chơi. Các nốt cùng cột được nhấn cùng lúc."
			: task?.kind === "self"
				? "Thực hiện chậm rồi tự đối chiếu. Chỉ chọn Tôi đã làm được khi bạn thấy thoải mái."
				: task?.kind === "pedal"
					? "Nhấn phím, đạp pedal bên phải, nhả phím rồi nhả pedal."
					: task
						? "Nhấn Bắt đầu, chơi từng phím và thả hẳn trước khi chuyển. " +
							(task.blind
								? "Lượt này ẩn gợi ý. Nếu sai, nhấn Thử lại."
								: "Có thể bật Chỉ phím để xem chấm sáng.")
						: lesson.explain;
	const steps = [
		["Bạn cần làm gì?", task?.prompt ?? lesson.goal],
		["Cách thực hiện", action],
		["Tự kiểm tra", task?.criterion ?? lesson.example],
		["Nếu gặp khó", `${lesson.mistake} ${lesson.fix}`],
	];
	return (
		<>
			<Step
				index={i}
				total={steps.length}
				title={steps[i][0]}
				text={steps[i][1]}
			/>
			<div className="flex flex-wrap justify-between gap-2">
				<Button variant="outline" disabled={!i} onClick={() => go(i - 1)}>
					Quay lại
				</Button>
				{i < steps.length - 1 ? (
					<Button onClick={() => go(i + 1)}>Tiếp theo</Button>
				) : (
					<SheetClose asChild>
						<Button>Đã hiểu</Button>
					</SheetClose>
				)}
			</div>
		</>
	);
}

function BlackKeys({
	task,
	piano,
}: {
	task: Exercise;
	piano: ReturnType<typeof usePiano>;
}) {
	const [stage, go] = useState(0);
	const [index, point] = useState(0);
	const [feedback, say] = useState("");
	const { onInput, release, paused } = piano;
	const pitches = task.pattern;
	const pair = pitches.length === 2;
	const reverse = task.hand === "T";
	const size = pair ? "hai" : "ba";
	const position = pair
		? ["trái", "phải"]
		: reverse
			? ["phải", "giữa", "trái"]
			: ["trái", "giữa", "phải"];
	const finger = ["trỏ", "giữa", "áp út"][index];
	const hand = reverse ? "trái" : "phải";
	const find = task.blind
		? `Từ cụm ở bài tập 1, nhìn sang trái. Bỏ qua một cụm ${pair ? "ba" : "hai"} phím đen. Dừng ở cụm ${size} phím đen kế tiếp. Trên đàn 88 phím, đây là cụm ${size} thứ ba tính từ đầu trái.`
		: `Đếm từ đầu trái của đàn 88 phím, bỏ qua phím đen lẻ đầu tiên. Chỉ đếm cụm có đúng ${size} phím đen. Dừng ở cụm thứ tư, gần giữa đàn.`;
	const direction = reverse ? "từ phải sang trái" : "từ trái sang phải";
	const steps = [
		[
			"Nhìn cả cụm",
			`Phím đen xếp thành từng cụm, cách nhau bằng một khoảng rộng. Tìm cụm có đúng ${size} phím đen như các chấm vàng bên dưới. ${pair ? "Hai phím đầu của cụm ba không tính." : "Đừng bỏ qua phím ở giữa."}`,
		],
		["Tìm trên đàn", `${find} Dùng tay ${hand}, đi ${direction}.`],
		[
			"Chơi thử",
			`Dùng ngón ${finger} tay ${hand} nhấn phím đen ${position[index] === "giữa" ? "ở giữa" : `bên ${position[index]}`} có chấm vàng rồi thả ra.`,
		],
		[
			"Bạn đã chơi đúng cả cụm",
			`Hãy nhớ hướng đi ${direction}. Đóng hướng dẫn rồi bắt đầu lượt của bạn. ${task.blind ? "Lượt chính sẽ ẩn chấm vàng." : ""}`,
		],
	];
	useEffect(() => {
		if (stage !== 2 || paused) return;
		const seq = new Sequence(task);
		onInput.current = (e) => {
			const result = seq.input(e);
			if (typeof result !== "string") {
				say("");
				go(3);
				return;
			}
			if (!result) return;
			point(seq.index);
			if (e.kind === "down" && !seq.holding) {
				const target = pitches[seq.index];
				say(
					Math.abs(target - e.key) === 12
						? `Đúng vị trí nhưng nhầm cụm. Tìm cụm cùng loại bên ${target > e.key ? "phải" : "trái"}.`
						: "Nhả các phím rồi thử lại ở chấm vàng.",
				);
			} else say(result);
		};
		return () => {
			onInput.current = null;
			release();
		};
	}, [stage, paused, onInput, release, task, pitches]);
	function move(next: number) {
		point(0);
		say("");
		go(next);
	}
	return (
		<>
			<Step
				index={stage}
				total={4}
				title={steps[stage][0]}
				text={steps[stage][1]}
			/>
			<div className="rounded-xl border border-border bg-card p-4">
				<div className="flex flex-wrap justify-between gap-1 text-sm text-muted">
					<span>
						{piano.touch ? "Đàn mô phỏng" : "Đàn MIDI"} · Tay {hand}
					</span>
					<span>{reverse ? "← Phải sang trái" : "Trái sang phải →"}</span>
				</div>
				<Keyboard
					key={piano.generation}
					state={piano.state}
					zoom
					painted={piano.painted}
					markers={stage === 2 ? [pitches[index]] : pitches}
					play={stage === 2 ? piano.touch : undefined}
				/>
				<p role="status" className="text-sm text-primary">
					{feedback ||
						(stage === 2
							? "Nhấn và nhả từng phím theo chấm vàng."
							: stage === 3
								? "Đã hoàn thành lượt thử."
								: `Chấm vàng đánh dấu cả cụm ${size} phím.`)}
				</p>
			</div>
			<div className="flex flex-wrap justify-between gap-2">
				<Button
					variant="outline"
					disabled={!stage}
					onClick={() => move(stage === 3 ? 0 : stage - 1)}
				>
					{stage === 3 ? "Tập lại" : "Quay lại"}
				</Button>
				{paused ? (
					<Button
						onClick={() => {
							move(1);
							piano.resume();
						}}
					>
						Tiếp tục nhận phím
					</Button>
				) : stage < 2 ? (
					<Button onClick={() => move(stage + 1)}>
						{stage === 0 ? "Tiếp theo" : "Chơi thử"}
					</Button>
				) : (
					<SheetClose asChild>
						<Button variant={stage === 3 ? "default" : "outline"}>
							Về bài học
						</Button>
					</SheetClose>
				)}
			</div>
		</>
	);
}
