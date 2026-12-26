"use client";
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
import { Button, variants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
	Accordion,
	AccordionItem,
	AccordionTrigger,
	AccordionContent,
} from "@/components/ui/accordion";
import { chapters, versions } from "@/lib/learn/course";
import { type Entry, status, today } from "@/lib/learn/progress";
import { useLearning } from "./use-learning";
import { LessonRoom } from "./room";
import { useState } from "react";

import { History } from "./history";
export function Hub({
	recent,
	view,
	id,
	revision,
	initial,
	partition,
}: {
	recent: { id: string; title: string; a: number; b: number } | null;
	view: "home" | "catalog" | "lesson";
	id?: string;
	revision: number;
	initial: Entry[];
	partition: string;
}) {
	const { events, sync, message } = useLearning(initial, partition);
	const lessons = versions[revision - 1];
	const rec = today(events, lessons);
	const next = lessons.find((l) => l.id === rec.id) ?? lessons[0];
	const selected = lessons.find((l) => l.id === id);
	const [error, warn] = useState(false);
	const progress = (
		<div className="course-progress">
			<div className="row">
				<span>{view === "home" ? "Nhập môn piano" : "Tiến độ"}</span>
				<span>{rec.completed} / 24 bài</span>
			</div>
			<Progress
				aria-label="Tiến độ giáo trình"
				value={(rec.completed / 24) * 100}
			/>
		</div>
	);
	return (
		<main className="studio school">
			<header>
				<Link href="/" aria-label="Trang chủ">
					<Brand />
				</Link>
				<nav aria-label="Điều hướng chính">
					<Link
						href="/learn"
						aria-current={view === "catalog" ? "page" : undefined}
					>
						<BookOpen size={17} />
						Giáo trình
					</Link>
					<Link href="/tutor">Gia sư</Link>
					<Link href="/library">Thư viện</Link>
					<Link href="/setup">
						<Piano size={18} />
						Phòng đàn
					</Link>
					<Button
						variant="ghost"
						aria-label="Đăng xuất"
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
			{error && <p role="alert">Chưa thể đăng xuất. Thử lại.</p>}
			<div className="row breadcrumb">
				<span>
					{selected
						? `Chương ${selected.chapter + 1} · ${chapters[selected.chapter]}`
						: view === "home"
							? "Hôm nay"
							: "Lộ trình học"}
				</span>
				<span role="status" className="sync">
					{message}
					{message !== "Đã đồng bộ" &&
						message !== "Đang lưu…" &&
						message !== "Đang đồng bộ…" && (
							<Button variant="ghost" onClick={() => sync()}>
								<RefreshCw size={16} />
								Thử lại
							</Button>
						)}
				</span>
			</div>
			{selected ? (
				<LessonRoom
					lesson={selected}
					events={events}
					sync={sync}
					nextId={lessons[Number(selected.id)]?.id}
				/>
			) : view === "home" ? (
				<>
					<section className="overture">
						<div className="vista">
							<Landscape />
						</div>
						<div className="feature">
							<p className="eyebrow">
								Bài {next.id} · {chapters[next.chapter]}
							</p>
							<h1>{next.title}</h1>
							<p className="lead">{next.goal}</p>
							<p className="reason">{rec.reason}</p>
							<Link className={variants()} href={`/learn/${next.id}`}>
								{rec.step === 3
									? "Học lại"
									: rec.step
										? "Tiếp tục học"
										: "Bắt đầu học"}
								<ArrowRight size={18} />
							</Link>
						</div>
					</section>
					<div className="row overview">
						{progress}
						<Link className={variants({ variant: "outline" })} href="/learn">
							Xem 24 bài
							<ChevronRight size={17} />
						</Link>
						<Link
							className={variants({ variant: "outline" })}
							href="/practice/binh-minh"
						>
							Luyện bài Bình minh
						</Link>
					</div>
					<Link href="/tutor" className="lesson-row mb-5">
						<div>
							<strong>Kế hoạch luyện hôm nay</strong>
							<p>Chọn thời lượng, ôn kỹ năng và hỏi gia sư</p>
						</div>
						<ChevronRight size={17} />
					</Link>
					{recent && (
						<Link href={`/practice/${recent.id}`} className="lesson-row mb-5">
							<div>
								Tiếp tục luyện · {recent.title}
								<p>
									Ô {recent.a}–{recent.b}
								</p>
							</div>
							<ChevronRight size={17} />
						</Link>
					)}
					<h2 id="history">Lịch sử học</h2>
					<History data={events} />
				</>
			) : (
				<>
					<div className="row course-title">
						<h1>Nhập môn piano</h1>
						{progress}
					</div>
					<p className="lead">
						6 chương · 24 bài · 48 bài tập. Bạn có thể mở bất kỳ bài nào và học
						lại khi cần.
					</p>
					<Accordion
						type="multiple"
						defaultValue={[String(next.chapter)]}
						className="chapters"
					>
						{chapters.map((name, index) => {
							const items = lessons.filter((l) => l.chapter === index);
							return (
								<AccordionItem key={name} value={String(index)}>
									<AccordionTrigger>
										<span className="chapter-index">0{index + 1}</span>
										<span className="chapter-name">{name}</span>
										<span className="text-muted">
											{items.filter((l) => status(l, events).done).length} / 4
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
														<strong>{l.title}</strong>
														<p>{l.goal}</p>
													</div>
													{state.done ? (
														<span className="text-success">
															<CheckCircle2 size={16} />
															Đã học
														</span>
													) : rec.id === l.id ? (
														<span className="text-primary">Đề xuất</span>
													) : state.step ? (
														<span>Đang học</span>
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
