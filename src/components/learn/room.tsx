"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button, variants } from "@/components/ui/button";
import {
	Accordion,
	AccordionTrigger,
	AccordionItem,
	AccordionContent,
} from "@/components/ui/accordion";
import { status, type Entry } from "@/lib/learn/progress";
import { assignment, ends } from "@/lib/learn/repertoire";
import { type Lesson, lookup } from "@/lib/learn/course";
import { useMidi } from "@/components/piano/use-midi";
import { History } from "./history";
import { Diagram } from "./diagram";
import { Guide } from "./guide";
import { Drill } from "./drill";
import { useReportScreen } from "@/components/tutor/screen";
export function LessonRoom({
	lesson: l,
	total,
	events,
	sync,
	nextId,
}: {
	lesson: Lesson;
	total: number;
	events: Entry[];
	sync: (event: Entry) => void;
	nextId?: string;
}) {
	const n = Number(l.id),
		piece = assignment(n);
	const link =
		n === 168
			? `/practice/${piece.id}?full=1`
			: `/practice/${piece.id}?a=${piece.a}&b=${piece.b}`;
	const midi = useMidi();
	const { history, step: saved, done } = status(l, events);
	const [review, preview] = useState(false);
	const [local, go] = useState<number | null>(null);
	const step = local ?? saved;
	const task = l.exercises[step - 1];
	useReportScreen({ step });
	const previous = l.requires[0];
	const last = history.findLast(
		(e) => e.step === step && e.version === l.version,
	);
	function record(
		result: Pick<
			Entry,
			"source" | "hits" | "errors" | "bpm" | "hints" | "passed"
		>,
	) {
		sync({
			lesson: l.id,
			version: l.version,
			step,
			id: crypto.randomUUID(),
			at: Date.now(),
			exercise: task?.id ?? null,
			...result,
		});
		if (result.passed) go(step + 1);
	}
	const confirm = () =>
		record({
			source: step === 0 ? "read" : "self",
			hits: null,
			errors: null,
			bpm: null,
			hints: false,
			passed: true,
		});
	return (
		<>
			<div className="row lesson-heading">
				<h1>{l.title}</h1>
				<span>
					Bài {l.id} / {total}
				</span>
			</div>
			<ol className="steps">
				{["Tìm hiểu", "Bài tập 1", "Bài tập 2", "Kết quả"].map((name, i) => (
					<li
						key={name}
						aria-current={step === i ? "step" : undefined}
						data-finished={i < step}
					>
						{i < step ? <Check size={16} /> : i + 1} {name}
					</li>
				))}
			</ol>
			{review || step === 0 || task?.kind === "self" ? (
				<section className="chapter-card">
					<div>
						<p className="eyebrow">
							{review || step === 0 ? "Mục tiêu" : "Tự đánh giá"}
						</p>
						<h2>{review || step === 0 ? l.goal : task.prompt}</h2>
						<p className="lead">
							{review || step === 0 ? l.explain : task.criterion}
						</p>
						<p className="example">
							{task?.kind === "self" && n > 24 && !review ? l.goal : l.example}
						</p>
						{piece.group && (
							<p>
								{piece.group} · Nếu quãng rộng, chia cho hai tay hoặc tập lần
								lượt trước khi ghép.
							</p>
						)}
						{ends.includes(n) && (
							<p>
								Tự kiểm tra cuối chương. Thử lại không chỉ phím, sau đó ôn bài
								nền nếu còn vấp.
							</p>
						)}
						{task?.kind === "self" && n > 24 && !review && (
							<Link href={link} className="lesson-link">
								Mở {piece.title} để thực hành <ArrowRight size={16} />
							</Link>
						)}
						<div className="flex flex-wrap gap-2">
							<Button onClick={review ? () => preview(false) : confirm}>
								{review
									? "Trở lại bài tập"
									: step === 0
										? "Vào bài tập"
										: "Tôi đã làm được"}
								<ArrowRight size={17} />
							</Button>
							<Guide lesson={l} task={task} />
						</div>
					</div>
					<Diagram lesson={l} />
				</section>
			) : task ? (
				<Drill
					key={task.id}
					task={task}
					lesson={l}
					midi={midi}
					last={last}
					record={record}
				/>
			) : (
				<section className="chapter-card">
					<div>
						<p className="eyebrow">Hoàn thành bài {l.id}</p>
						<h2>{l.goal}</h2>
						<p className="lead">
							Bạn đã đạt cả hai bài tập.{" "}
							{nextId
								? `Tiếp theo là ${lookup(nextId, 1)?.title}.`
								: "Bạn đã hoàn thành bài cuối. Chọn một tác phẩm để biểu diễn trọn vẹn."}
						</p>
						<div className="flex flex-wrap gap-3">
							<Link
								className={variants()}
								href={nextId ? `/learn/${nextId}` : link}
							>
								{nextId ? "Bài tiếp theo" : "Luyện tác phẩm"}
								<ArrowRight size={17} />
							</Link>
							<Button variant="outline" onClick={() => go(0)}>
								<RotateCcw size={16} />
								Học lại
							</Button>
							<Guide lesson={l} />
						</div>
					</div>
					<Diagram lesson={l} />
				</section>
			)}
			<div className="row lesson-nav">
				<Link href={link}>
					Áp dụng · {piece.title} ·{" "}
					{n === 168 ? "Trọn bài" : `Ô ${piece.a}–${piece.b}`} · {piece.bpm} BPM
				</Link>
				{!review && step > 0 && step < 3 ? (
					<Button variant="ghost" onClick={() => preview(true)}>
						Xem lại ví dụ
					</Button>
				) : (
					<Link href="/learn">Xem giáo trình</Link>
				)}
				{previous && (
					<Link href={`/learn/${previous}`}>
						Bài nền · {lookup(previous, 1)?.title}
					</Link>
				)}
			</div>
			<Accordion
				type="multiple"
				className="support"
				key={step === 3 ? "summary" : "lesson"}
				defaultValue={step === 3 ? ["history"] : []}
			>
				<AccordionItem value="fix">
					<AccordionTrigger>Lỗi thường gặp và cách sửa</AccordionTrigger>
					<AccordionContent>
						<p>{l.mistake}</p>
						<p className="text-primary">{l.fix}</p>
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="history">
					<AccordionTrigger>
						Lịch sử bài này {done ? "· Đã đạt" : ""}
					</AccordionTrigger>
					<AccordionContent>
						<History total={total} data={history} />
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</>
	);
}
