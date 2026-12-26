"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
	ArrowRight,
	Check,
	ChevronRight,
	RotateCcw,
	SkipForward,
	AudioLines,
	MessageCircle,
	BookOpen,
} from "lucide-react";
import {
	Accordion,
	AccordionItem,
	AccordionTrigger,
	AccordionContent,
} from "@/components/ui/accordion";
import { Brand } from "@/components/brand";
import { Button, variants } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { LivePanel, Notice, useConsent } from "@/components/tutor/live-panel";
import { personal } from "@/lib/library/model";
import { slots } from "@/lib/tutor/coach";
import type { Plan } from "@/server/plan";
type Props = {
	initial: Plan;
	partition: string;
	topics: Record<string, string>;
	services: { chat: string; live: string };
};
function Chat({
	partition,
	disabled,
}: {
	partition: string;
	disabled: string;
}) {
	const [agreed, agree] = useConsent(partition);
	const [question, write] = useState("");
	const [answer, reply] = useState("");
	const [pending, set] = useState(false);
	const request = useRef<AbortController | null>(null);
	useEffect(() => () => request.current?.abort(), []);
	async function ask() {
		const controller = new AbortController();
		request.current = controller;
		set(true);
		reply("");
		try {
			const r = await fetch("/api/tutor/chat", {
				method: "POST",
				headers: {
					"X-Practice-Scope": partition,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ question, consent: true }),
				signal: controller.signal,
			});
			const data = await r.json();
			reply(data.answer ?? data.error ?? "Kiểm tra lại phiên đăng nhập.");
		} catch {
			reply("Mất kết nối. Xem hướng dẫn trong mục Tại máy.");
		} finally {
			set(false);
		}
	}
	if (disabled) return <p>{disabled} Hướng dẫn tại máy vẫn hoạt động.</p>;
	return (
		<form
			className="grid gap-4"
			onSubmit={(e) => {
				e.preventDefault();
				if (pending || !question.trim()) return;
				agree(true);
				void ask();
			}}
		>
			<p>
				Chỉ gửi câu hỏi, mục tiêu và chỉ số của lượt tập phù hợp. Aria không lưu
				cuộc trò chuyện.
			</p>
			{agreed ? (
				<Button
					type="button"
					variant="ghost"
					className="justify-self-start px-0"
					onClick={() => {
						request.current?.abort();
						agree(false);
					}}
				>
					Rút lại đồng ý gửi dữ liệu cho Gemini
				</Button>
			) : (
				<Notice />
			)}
			<label htmlFor="question">Câu hỏi của bạn</label>
			<Input
				value={question}
				id="question"
				maxLength={600}
				onChange={(e) => write(e.target.value)}
				placeholder="Làm sao giữ đều nhịp?"
			/>
			<Button type="submit" disabled={pending || !question.trim()}>
				{pending
					? "Đang hỏi…"
					: agreed
						? "Hỏi Gemini"
						: "Đồng ý và hỏi Gemini"}
			</Button>
			<p className="whitespace-pre-wrap" role="status">
				{answer}
			</p>
		</form>
	);
}
export function Tutor({ initial, partition, topics, services }: Props) {
	const [plan, show] = useState(initial);
	const [saving, busy] = useState(false);
	const [error, warn] = useState("");
	const pending = useRef(false);
	const refresh = useCallback(
		async (change?: object) => {
			if (pending.current) return;
			pending.current = true;
			busy(true);
			try {
				const res = await fetch("/api/tutor/plan", {
					method: change ? "POST" : "GET",
					headers: {
						"X-Practice-Scope": partition,
						"Content-Type": "application/json",
					},
					body: change ? JSON.stringify(change) : undefined,
					cache: "no-store",
				});
				if (!res.ok) throw Error();
				show(await res.json());
				warn("");
			} catch {
				warn("Chưa đồng bộ được. Kiểm tra mạng và thử lại.");
			} finally {
				busy(false);
				pending.current = false;
			}
		},
		[partition],
	);
	useEffect(() => {
		const reload = () => void refresh();
		reload();
		window.addEventListener("focus", reload);
		window.addEventListener("pageshow", reload);
		return () => {
			window.removeEventListener("focus", reload);
			window.removeEventListener("pageshow", reload);
		};
	}, [refresh]);
	const done = plan.items.filter((t) => t.state === "done").length;
	const current = plan.items.findIndex((t) => !t.state);
	const advice = plan.advice;
	const marked = plan.items.some((t) => t.state);
	return (
		<main className="studio school tutor">
			<header>
				<Link href="/" aria-label="Trang chủ">
					<Brand />
				</Link>
				<nav>
					<Link href="/">Hôm nay</Link>
					<Link href="/learn">Giáo trình</Link>
					<Link href="/library">Thư viện</Link>
				</nav>
			</header>
			<div className="row">
				<div>
					<p className="eyebrow">Gia sư piano</p>
					<h1>Buổi tập hôm nay</h1>
				</div>
				<div className="tutor-progress">
					<span>
						{done} / 5 mục hoàn thành · {plan.minutes} phút
					</span>
					<Progress aria-label="Tiến độ buổi tập" value={done * 20} />
				</div>
			</div>
			<a href="#support" className="lesson-link tutor-jump">
				Hỏi gia sư <ChevronRight size={16} />
			</a>
			{plan.goalPiece && (
				<Link
					data-private={personal(plan.goalPiece.piece) || undefined}
					className="lesson-link"
					href="/library"
				>
					Mục tiêu · {plan.goalPiece.title} · Ô {plan.goalPiece.a}–
					{plan.goalPiece.b} · Bài bổ trợ {plan.goalPiece.lesson}
				</Link>
			)}
			<div className="tutor-grid">
				<section aria-label="Kế hoạch luyện tập">
					<fieldset disabled={saving} className="tutor-selects">
						<div>
							Thời lượng
							{marked ? (
								<p>{plan.minutes} phút</p>
							) : (
								<Choice
									title="Thời lượng"
									options={{
										15: "15 phút",
										30: "30 phút",
										45: "45 phút",
										60: "60 phút",
									}}
									value={String(plan.minutes)}
									choose={(v) => void refresh({ minutes: Number(v) })}
								/>
							)}
						</div>
						<div>
							Kỹ năng trọng tâm
							{plan.items[2].state ? (
								<p>{plan.items[2].title}</p>
							) : (
								<Choice
									numericOrder
									title="Kỹ năng trọng tâm"
									options={{ auto: "Tự điều chỉnh", ...topics }}
									value={plan.focus}
									choose={(focus) => void refresh({ focus })}
								/>
							)}
						</div>
					</fieldset>
					{marked && (
						<p className="text-muted text-sm">
							Để đổi thời lượng, hãy mở lại các mục đã đánh dấu.
						</p>
					)}
					{error && (
						<p role="alert">
							{error}
							<Button variant="ghost" onClick={() => void refresh()}>
								Thử lại
							</Button>
						</p>
					)}
					<ol className="itinerary">
						{plan.items.map((item, i) => {
							const mark = (state: string) =>
								void refresh({ state, slot: i, href: item.href });
							return (
								<li
									key={slots[i]}
									data-private={
										personal(
											/^\/practice\/([^?]+)/.exec(item.href)?.[1] ?? "",
										) || undefined
									}
									aria-current={i === current ? "step" : undefined}
								>
									<span className="number">
										{item.state === "done" ? <Check /> : `0${i + 1}`}
									</span>
									<div className="min-w-0">
										<p className="eyebrow">
											{slots[i]} · {item.minutes} phút
										</p>
										<h2>{item.title}</h2>
										{item.state ? (
											<div className="flex items-center gap-3">
												<span>
													{item.state === "skip"
														? "Đã bỏ qua"
														: "Đã hoàn thành"}
												</span>
												<Button
													variant="ghost"
													disabled={saving}
													onClick={() => mark("open")}
												>
													<RotateCcw size={16} />
													Mở lại
												</Button>
											</div>
										) : (
											<>
												<p>{item.reason}</p>
												<div className="flex flex-wrap items-center gap-1 mt-3">
													<Link
														className={variants({
															variant: current === i ? "default" : "outline",
														})}
														href={item.href}
														prefetch={false}
													>
														{i === 4 ? "Xem lịch sử" : "Mở bài"}
														<ArrowRight size={16} />
													</Link>
													<Button
														variant="ghost"
														disabled={saving}
														onClick={() => mark("done")}
													>
														<Check size={16} />
														Đã xong
													</Button>
													<Button
														variant="ghost"
														disabled={saving}
														onClick={() => mark("skip")}
													>
														<SkipForward size={16} />
														Bỏ qua
													</Button>
												</div>
											</>
										)}
									</div>
								</li>
							);
						})}
					</ol>
				</section>
				<aside id="support" className="flex flex-col gap-5">
					<div className="mentor">
						<h2>Hỏi gia sư</h2>
						<Tabs defaultValue="local">
							<TabsList aria-label="Hình thức hỗ trợ">
								<TabsTrigger value="local">
									<BookOpen size={16} />
									Tại máy
								</TabsTrigger>
								<TabsTrigger value="chat">
									<MessageCircle size={16} />
									Chat
								</TabsTrigger>
								<TabsTrigger value="live">
									<AudioLines size={16} />
									Live
								</TabsTrigger>
							</TabsList>
							<TabsContent value="local">
								<p className="eyebrow">Mục tiêu</p>
								<p>{plan.goal}</p>
								<Accordion type="single" collapsible>
									<AccordionItem value="example">
										<AccordionTrigger>Thực hành thế nào?</AccordionTrigger>
										<AccordionContent>{plan.example}</AccordionContent>
									</AccordionItem>
									<AccordionItem value="mistake">
										<AccordionTrigger>Lỗi nào thường gặp?</AccordionTrigger>
										<AccordionContent>
											<p>{plan.mistake}</p>
											<p className="mt-2">{plan.tip}</p>
										</AccordionContent>
									</AccordionItem>
								</Accordion>
								<Link className="lesson-link" href={plan.items[2].href}>
									Mở bài kỹ thuật <ChevronRight size={16} />
								</Link>
							</TabsContent>
							<TabsContent value="chat">
								<Chat partition={partition} disabled={services.chat} />
							</TabsContent>
							<TabsContent value="live">
								<LivePanel partition={partition} disabled={services.live} />
							</TabsContent>
						</Tabs>
					</div>
					<section className="mentor">
						<h2>Nhịp và độ chính xác</h2>
						{advice ? (
							<>
								<p>
									{advice.source === "midi" ? "MIDI" : "Mô phỏng"} ·{" "}
									{plan.pieceTitle}
								</p>
								<dl>
									{[
										["Đúng nốt", `${advice.accuracy}%`],
										[
											"Lệch nhịp",
											advice.timing === null
												? "Chưa đo"
												: `${advice.timing} ms`,
										],
										[
											"Lệch độ dài",
											advice.release === null
												? "Chưa đo"
												: `${advice.release} ms`,
										],
										[
											"Lệch hai bè cùng phách",
											advice.coordination === null
												? "Chưa đo"
												: `${advice.coordination} ms`,
										],
									].map(([label, v]) => (
										<div key={label} className="row">
											<dt>{label}</dt>
											<dd>{v}</dd>
										</div>
									))}
								</dl>
								<p>{advice.reason}</p>
							</>
						) : (
							<>
								<p>
									{plan.latest === null
										? "Chưa có lượt theo nhịp đủ dữ liệu."
										: `Lượt gần nhất đúng ${plan.latest}% nốt.`}{" "}
									Chọn Theo nhịp và chơi ít nhất 8 nốt. Tập hai lượt cùng đoạn,
									cùng tay ở cùng tốc độ để nhận gợi ý.
								</p>
								<Link className="lesson-link" href={`/practice/${plan.piece}`}>
									Vào phòng luyện <ChevronRight size={16} />
								</Link>
							</>
						)}
					</section>
				</aside>
			</div>
		</main>
	);
}
