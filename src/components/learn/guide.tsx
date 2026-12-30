"use client";
import { useEffect, useState } from "react";
import { Narration } from "./narration";
import { CircleHelp } from "lucide-react";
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
import { LessonCoach } from "./lesson-coach";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { Sequence } from "@/lib/learn/trainer";
import { useTr } from "@/components/locale";

type Props = {
	lesson: Lesson;
	task?: Exercise;
	piano?: ReturnType<typeof usePiano>;
	disabled?: boolean;
};
export function Guide({ lesson, task, piano, disabled }: Props) {
	const tr = useTr();
	const [open, setOpen] = useState(false);
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<Button variant="outline" disabled={disabled}>
					<CircleHelp size={17} />
					{tr("Hướng dẫn")}
				</Button>
			</SheetTrigger>
			<SheetContent
				side="bottom"
				className="max-h-[95dvh] overflow-y-auto rounded-t-2xl border-border"
			>
				{open && (
					<div className="mx-auto grid w-full max-w-3xl gap-3 px-5 py-4 sm:px-8 sm:py-5">
						<SheetTitle className="pr-10 font-serif text-2xl">
							{tr(lesson.title)}
						</SheetTitle>
						<SheetDescription>
							{tr(
								`Bài ${lesson.id} · ${
									task === lesson.exercises[1]
										? "Bài tập 2"
										: task
											? "Bài tập 1"
											: "Tìm hiểu"
								} · Không tính điểm`,
							)}
						</SheetDescription>
						<Tabs defaultValue="steps" className="min-w-0 gap-3">
							<TabsList className="w-full">
								<TabsTrigger value="steps">{tr("Từng bước")}</TabsTrigger>
								<TabsTrigger value="coach">{tr("Gia sư")}</TabsTrigger>
							</TabsList>
							<TabsContent
								value="steps"
								className="grid gap-4 data-[state=inactive]:hidden"
							>
								{lesson.id === "05" || lesson.id === "06" ? (
									piano ? (
										<BlackKeys
											task={task ?? lesson.exercises[0]}
											piano={piano}
										/>
									) : (
										<Preview task={task ?? lesson.exercises[0]} />
									)
								) : (
									<Walkthrough lesson={lesson} task={task} />
								)}
							</TabsContent>
							<TabsContent value="coach" className="min-w-0">
								{piano ? (
									<LessonCoach
										lesson={lesson}
										task={task ?? lesson.exercises[0]}
										piano={piano}
									/>
								) : (
									<CoachPreview
										lesson={lesson}
										task={task ?? lesson.exercises[0]}
									/>
								)}
							</TabsContent>
						</Tabs>
					</div>
				)}
			</SheetContent>
		</Sheet>
	);
}
function CoachPreview({ lesson, task }: { lesson: Lesson; task: Exercise }) {
	const piano = usePiano(undefined, true);
	return <LessonCoach lesson={lesson} task={task} piano={piano} />;
}
function Preview({ task }: { task: Exercise }) {
	const piano = usePiano(undefined, true);
	return <BlackKeys task={task} piano={piano} />;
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
	const tr = useTr();
	return (
		<>
			<Progress
				aria-label={tr("Tiến độ hướng dẫn")}
				value={(100 * (index + 1)) / total}
			/>
			<div aria-live="polite" className="grid gap-2">
				<p className="text-sm font-medium text-primary">
					{tr(`Bước ${index + 1} / ${total} · ${title}`)}
				</p>
				<p>{tr(text)}</p>
			</div>
			<Narration text={`${tr(title)}. ${tr(text)}`} />
		</>
	);
}
function Walkthrough({ lesson, task }: Props) {
	const tr = useTr();
	const [i, go] = useState(0);
	const action =
		task?.kind === "pulse"
			? "Chọn tốc độ chậm. Nhấn Bắt đầu, nghe hết tiếng đếm vào rồi chơi. Các nốt cùng cột được nhấn cùng lúc."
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
		["Nếu gặp khó", `${tr(lesson.mistake)} ${tr(lesson.fix)}`],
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
					{tr("Quay lại")}
				</Button>
				{i < steps.length - 1 ? (
					<Button onClick={() => go(i + 1)}>{tr("Tiếp theo")}</Button>
				) : (
					<SheetClose asChild>
						<Button>{tr("Đã hiểu")}</Button>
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
	const tr = useTr();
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
						{piano.touch ? tr("Đàn mô phỏng") : tr("Đàn MIDI")} ·{" "}
						{tr(reverse ? "Tay trái" : "Tay phải")}
					</span>
					<span>
						{reverse ? tr("← Phải sang trái") : tr("Trái sang phải →")}
					</span>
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
					{tr(feedback) ||
						(stage === 2
							? tr("Nhấn và nhả từng phím theo chấm vàng.")
							: stage === 3
								? tr("Đã hoàn thành lượt thử.")
								: tr(`Chấm vàng đánh dấu cả cụm ${size} phím.`))}
				</p>
			</div>
			<div className="flex flex-wrap justify-between gap-2">
				<Button
					variant="outline"
					disabled={!stage}
					onClick={() => move(stage === 3 ? 0 : stage - 1)}
				>
					{stage === 3 ? tr("Tập lại") : tr("Quay lại")}
				</Button>
				{paused ? (
					<Button
						onClick={() => {
							move(1);
							piano.resume();
						}}
					>
						{tr("Tiếp tục nhận phím")}
					</Button>
				) : stage < 2 ? (
					<Button onClick={() => move(stage + 1)}>
						{stage === 0 ? tr("Tiếp theo") : tr("Chơi thử")}
					</Button>
				) : (
					<SheetClose asChild>
						<Button variant={stage === 3 ? "default" : "outline"}>
							{tr("Về bài học")}
						</Button>
					</SheetClose>
				)}
			</div>
		</>
	);
}
