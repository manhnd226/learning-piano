"use client";
import { CoachContext } from "./coach-context";
import Link from "next/link";
import {
	ArrowRight,
	BookOpen,
	CheckCircle2,
	ChevronRight,
	LogOut,
	Piano,
	RefreshCw,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Landscape } from "@/components/landscape";
import { client } from "@/lib/client";
import { personal } from "@/lib/library/model";
import { Button, variants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
	Accordion,
	AccordionItem,
	AccordionTrigger,
	AccordionContent,
} from "@/components/ui/accordion";
import { ends, groups } from "@/lib/learn/repertoire";
import { chapters, versions } from "@/lib/learn/course";
import { type Entry, status, today } from "@/lib/learn/progress";
import { useLearning } from "./use-learning";
import { LessonRoom } from "./room";
import { useState } from "react";

import { History } from "./history";
import { LanguageSwitch, useTr } from "@/components/locale";
export function Hub({
	recent,
	view,
	id,
	revision,
	initial,
	partition,
	liveDisabled,
}: {
	recent: { id: string; title: string; a: number; b: number } | null;
	view: "home" | "catalog" | "lesson";
	id?: string;
	revision: number;
	initial: Entry[];
	partition: string;
	liveDisabled: string;
}) {
	const tr = useTr();
	const { events, sync, message } = useLearning(initial, partition);
	const lessons = versions[revision - 1];
	const count = lessons.length;
	// Teaching order, not the order in which chapters were written.
	const visible = [...new Set(lessons.map((l) => l.chapter))];
	const rec = today(events, lessons);
	const next = lessons.find((l) => l.id === rec.id) ?? lessons[0];
	const selected = lessons.find((l) => l.id === id);
	const [error, warn] = useState(false);
	const progress = (
		<div className="course-progress">
			<div className="row">
				<span>{view === "home" ? tr("Giáo trình piano") : tr("Tiến độ")}</span>
				<span>{tr(`${rec.completed} / ${count} bài`)}</span>
			</div>
			<Progress
				aria-label={tr("Tiến độ giáo trình")}
				value={(rec.completed / count) * 100}
			/>
		</div>
	);
	return (
		<main className="studio school">
			<header>
				<Link href="/" aria-label={tr("Trang chủ")}>
					<Brand />
				</Link>
				<nav aria-label={tr("Điều hướng chính")}>
					<Link
						href="/learn"
						aria-current={view === "catalog" ? "page" : undefined}
					>
						<BookOpen size={17} />
						{tr("Giáo trình")}
					</Link>
					<Link href="/tutor">{tr("Gia sư")}</Link>
					<Link href="/library">{tr("Thư viện")}</Link>
					<Link href="/setup">
						<Piano size={18} />
						{tr("Phòng đàn")}
					</Link>
					<LanguageSwitch />
					<Button
						variant="ghost"
						aria-label={tr("Đăng xuất")}
						onClick={async () => {
							const reply = await client.signOut();
							if (!reply.error) location.assign("/login");
							else warn(true);
						}}
					>
						<LogOut size={18} />
					</Button>
				</nav>
			</header>
			{error && <p role="alert">{tr("Chưa thể đăng xuất. Thử lại.")}</p>}
			<div className="row breadcrumb">
				<span>
					{selected
						? tr(
								`Chương ${visible.indexOf(selected.chapter) + 1} · ${chapters[selected.chapter]}`,
							)
						: view === "home"
							? tr("Hôm nay")
							: tr("Lộ trình học")}
				</span>
				<span role="status" className="sync">
					{tr(message)}
					{message !== "Đã đồng bộ" &&
						message !== "Đang lưu…" &&
						message !== "Đang đồng bộ…" && (
							<Button variant="ghost" onClick={() => sync()}>
								<RefreshCw size={16} />
								{tr("Thử lại")}
							</Button>
						)}
				</span>
			</div>
			{selected ? (
				<CoachContext.Provider value={{ partition, disabled: liveDisabled }}>
					<LessonRoom
						lesson={selected}
						total={count}
						events={events}
						sync={sync}
						nextId={lessons[lessons.indexOf(selected) + 1]?.id}
					/>
				</CoachContext.Provider>
			) : view === "home" ? (
				<>
					<section className="overture">
						<div className="vista">
							<Landscape />
						</div>
						<div className="feature">
							<p className="eyebrow">
								{tr(`Bài ${next.id} · ${chapters[next.chapter]}`)}
							</p>
							<h1>{tr(next.title)}</h1>
							<p className="lead">{tr(next.goal)}</p>
							<p className="reason">{tr(rec.reason)}</p>
							<Link className={variants()} href={`/learn/${next.id}`}>
								{rec.step === 3
									? tr("Học lại")
									: rec.step
										? tr("Tiếp tục học")
										: tr("Bắt đầu học")}
								<ArrowRight size={18} />
							</Link>
						</div>
					</section>
					<div className="row overview">
						{progress}
						<Link className={variants({ variant: "outline" })} href="/learn">
							{tr(`Xem ${count} bài`)}
							<ChevronRight size={17} />
						</Link>
						<Link
							className={variants({ variant: "outline" })}
							href="/practice/binh-minh"
						>
							{tr("Luyện bài Bình minh")}
						</Link>
					</div>
					<Link href="/tutor" className="lesson-row mb-5">
						<div>
							<strong>{tr("Kế hoạch luyện hôm nay")}</strong>
							<p>{tr("Chọn thời lượng, ôn kỹ năng và hỏi gia sư")}</p>
						</div>
						<ChevronRight size={17} />
					</Link>
					{recent && (
						<Link
							data-private={personal(recent.id) || undefined}
							href={`/practice/${recent.id}`}
							className="lesson-row mb-5"
						>
							<div>
								{tr(`Tiếp tục luyện · ${recent.title}`)}
								<p>{tr(`Ô ${recent.a}–${recent.b}`)}</p>
							</div>
							<ChevronRight size={17} />
						</Link>
					)}
					<h2 id="history">{tr("Lịch sử học")}</h2>
					<History total={count} data={events} />
				</>
			) : (
				<>
					<div className="row course-title">
						<h1>{tr("Giáo trình piano")}</h1>
						{progress}
					</div>
					<p className="lead">
						{tr(
							`${visible.length} chương · ${count} bài · ${count * 2} bài tập. Bạn có thể mở bất kỳ bài nào và học lại khi cần.`,
						)}
					</p>
					{count > 24 && (
						<p className="text-muted">
							{tr(
								`Chương ${visible.length === 3 ? "3" : `3–${visible.length}`} đang thử nghiệm, chờ kiểm tra trên đàn thật.`,
							)}
						</p>
					)}
					<Accordion
						type="multiple"
						defaultValue={[String(next.chapter)]}
						className="chapters"
					>
						{visible.map((chapter, index) => {
							const items = lessons.filter((l) => l.chapter === chapter);
							return (
								<AccordionItem key={chapter} value={String(chapter)}>
									<AccordionTrigger>
										<span className="chapter-index">0{index + 1}</span>
										<span className="chapter-name">
											{tr(chapters[chapter])}
										</span>
										<span className="text-muted">
											{items.filter((l) => status(l, events).done).length} /{" "}
											{items.length}
										</span>
									</AccordionTrigger>
									<AccordionContent>
										{items.map((l) => {
											const state = status(l, events);
											return (
												<Link
													key={l.id}
													className="lesson-row"
													href={`/learn/${l.id}`}
												>
													<span>{l.id}</span>
													<div>
														{chapter === 6 &&
															(Number(l.id) - 113) % 8 === 0 && (
																<p className="eyebrow">
																	{tr(groups[(Number(l.id) - 113) / 8])}
																</p>
															)}
														<strong>
															{ends.includes(Number(l.id))
																? tr("Tự kiểm tra · ")
																: ""}
															{tr(l.title)}
														</strong>
														<p>{tr(l.goal)}</p>
													</div>
													{state.done ? (
														<span className="text-success">
															<CheckCircle2 size={16} />
															{tr("Đã học")}
														</span>
													) : rec.id === l.id ? (
														<span className="text-primary">
															{tr("Đề xuất")}
														</span>
													) : state.step ? (
														<span>{tr("Đang học")}</span>
													) : null}
													<ChevronRight size={17} />
												</Link>
											);
										})}
									</AccordionContent>
								</AccordionItem>
							);
						})}
					</Accordion>
				</>
			)}
		</main>
	);
}
