"use client";
import { useCallback, useEffect, useState } from "react";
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
import { useTr } from "@/components/locale";

const names = ["Tìm hiểu", "Bài tập 1", "Bài tập 2", "Kết quả"];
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
	const tr = useTr();
	const n = Number(l.id),
		piece = assignment(n);
	const link =
		n === 168
			? `/practice/${piece.id}?full=1`
			: `/practice/${piece.id}?a=${piece.a}&b=${piece.b}`;
	const midi = useMidi();
	const { history, step: saved, reached, done } = status(l, events);
	const [review, preview] = useState(false);
	const [local, go] = useState<number | null>(null);
	const step = local ?? saved;
	const [again, restart] = useState(false);
	const [busy, setBusy] = useState(false);
	const [notice, say] = useState("");
	const onBusy = useCallback((value: boolean) => {
		setBusy(value);
		if (!value) say("");
	}, []);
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
		if (result.passed) {
			go(step + 1);
			restart(false);
			say("");
		}
	}
	function move(next: number) {
		if (next < 0 || next >= names.length) return;
		if (busy) return say("Dừng lượt tập trước khi chuyển bước.");
		// Opening the first exercise counts as reading, same as the button.
		if (next === 1 && reached === 0) return confirm();
		if (next > reached)
			return say(`Hoàn thành ${names[reached]} để mở ${names[reached + 1]}.`);
		preview(false);
		restart(false);
		go(next);
		say("");
	}
	useEffect(() => {
		function onKey(e: KeyboardEvent) {
			if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
			// The on-screen piano, sliders and tabs prevent default when they use arrows.
			if (e.defaultPrevented || e.repeat) return;
			if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			if (
				e.target instanceof Element &&
				e.target.closest(
					"input, textarea, select, [contenteditable], [role=dialog], [role=listbox], [role=combobox]",
				)
			)
				return;
			if (document.querySelector("[role=dialog][data-state=open]")) return;
			e.preventDefault();
			move(step + (e.key === "ArrowLeft" ? -1 : 1));
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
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
				<h1>{tr(l.title)}</h1>
				<span>{tr(`Bài ${l.id} / ${total}`)}</span>
			</div>
			<ol className="steps">
				{names.map((name, i) => (
					<li
						key={name}
						aria-current={step === i ? "step" : undefined}
						data-finished={i !== step && i < reached}
					>
						<button
							type="button"
							disabled={i !== step && (busy || i > reached)}
							onClick={() => i !== step && move(i)}
						>
							{i !== step && i < reached ? <Check size={16} /> : i + 1}{" "}
							{tr(name)}
						</button>
					</li>
				))}
			</ol>
			<p className="steps-hint" role="status">
				{tr(notice) || (
					<span className="pointer-coarse:hidden">
						{tr("Phím ← → để xem lại các bước")}
					</span>
				)}
			</p>
			{review || step === 0 || task?.kind === "self" ? (
				<section className="chapter-card">
					<div>
						<p className="eyebrow">
							{review || step === 0 ? tr("Mục tiêu") : tr("Tự đánh giá")}
						</p>
						<h2>{review || step === 0 ? tr(l.goal) : tr(task.prompt)}</h2>
						<p className="lead">
							{review || step === 0 ? tr(l.explain) : tr(task.criterion)}
						</p>
						<p className="example">
							{task?.kind === "self" && n > 24 && !review
								? tr(l.goal)
								: tr(l.example)}
						</p>
						{piece.group && (
							<p>
								{tr(
									`${piece.group} · Nếu quãng rộng, chia cho hai tay hoặc tập lần lượt trước khi ghép.`,
								)}
							</p>
						)}
						{ends.includes(n) && (
							<p>
								{tr(
									"Tự kiểm tra cuối chương. Thử lại không chỉ phím, sau đó ôn bài nền nếu còn vấp.",
								)}
							</p>
						)}
						{task?.kind === "self" && n > 24 && !review && (
							<Link href={link} className="lesson-link">
								{tr(`Mở ${piece.title} để thực hành`)} <ArrowRight size={16} />
							</Link>
						)}
						<div className="flex flex-wrap gap-2">
							<Button
								onClick={
									review
										? () => preview(false)
										: step === 0 && reached > 0 && !again
											? () => move(1)
											: confirm
								}
							>
								{review
									? tr("Trở lại bài tập")
									: step === 0
										? tr("Vào bài tập")
										: tr("Tôi đã làm được")}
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
					onBusy={onBusy}
				/>
			) : (
				<section className="chapter-card">
					<div>
						<p className="eyebrow">{tr(`Hoàn thành bài ${l.id}`)}</p>
						<h2>{tr(l.goal)}</h2>
						<p className="lead">
							{tr(
								`Bạn đã đạt cả hai bài tập. ${
									nextId
										? `Tiếp theo là ${lookup(nextId, 1)?.title}.`
										: "Bạn đã hoàn thành bài cuối. Chọn một tác phẩm để biểu diễn trọn vẹn."
								}`,
							)}
						</p>
						<div className="flex flex-wrap gap-3">
							<Link
								className={variants()}
								href={nextId ? `/learn/${nextId}` : link}
							>
								{nextId ? tr("Bài tiếp theo") : tr("Luyện tác phẩm")}
								<ArrowRight size={17} />
							</Link>
							<Button
								variant="outline"
								onClick={() => {
									go(0);
									restart(true);
								}}
							>
								<RotateCcw size={16} />
								{tr("Học lại")}
							</Button>
							<Guide lesson={l} />
						</div>
					</div>
					<Diagram lesson={l} />
				</section>
			)}
			<div className="row lesson-nav">
				<Link href={link}>
					{tr(
						`Áp dụng · ${tr(piece.title)} · ${n === 168 ? "Trọn bài" : `Ô ${piece.a}–${piece.b}`} · ${piece.bpm} BPM`,
					)}
				</Link>
				{!review && step > 0 && step < 3 ? (
					<Button variant="ghost" onClick={() => preview(true)}>
						{tr("Xem lại ví dụ")}
					</Button>
				) : (
					<Link href="/learn">{tr("Xem giáo trình")}</Link>
				)}
				{previous && (
					<Link href={`/learn/${previous}`}>
						{tr(`Bài nền · ${lookup(previous, 1)?.title}`)}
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
					<AccordionTrigger>
						{tr("Lỗi thường gặp và cách sửa")}
					</AccordionTrigger>
					<AccordionContent>
						<p>{tr(l.mistake)}</p>
						<p className="text-primary">{tr(l.fix)}</p>
					</AccordionContent>
				</AccordionItem>
				<AccordionItem value="history">
					<AccordionTrigger>
						{tr(`Lịch sử bài này ${done ? "· Đã đạt" : ""}`)}
					</AccordionTrigger>
					<AccordionContent>
						<History total={total} data={history} />
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</>
	);
}
