"use client";
import Link from "next/link";
import { useState } from "react";
import {
	ArrowUpFromLine,
	BookOpen,
	Piano,
	Star,
	SlidersHorizontal,
	Play,
	Download,
	Music2,
} from "lucide-react";
import { Brand } from "@/components/brand";
import { Button, variants } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
	Sheet,
	SheetTrigger,
	SheetContent,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import {
	Accordion,
	AccordionItem,
	AccordionContent,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { duration, personal, type Card } from "@/lib/library/model";
import { GoalSheet, type Goal } from "./goal";
import { Importer } from "./importer";
import { LanguageSwitch, useLocale, useTr } from "@/components/locale";

const shelves = ["Quen thuộc", "Giáng sinh", "Cổ điển", "Điện ảnh"];
const empty = {
	mood: "",
	level: "",
	style: "",
	skill: "",
	time: "",
	recent: "",
};
export function Collection({
	items,
	topics,
	goal,
	partition,
}: {
	items: Card[];
	topics: Record<string, string>;
	goal: Goal;
	partition: string;
}) {
	const tr = useTr();
	const dates = useLocale() === "en" ? "en-GB" : "vi-VN";
	const [target, aim] = useState<Card | null>(null);
	const [cards, set] = useState(items);
	const [tab, select] = useState("built");
	const [query, search] = useState("");
	const [only, toggle] = useState(false);
	const [filters, filter] = useState(empty);
	const [open, show] = useState(false);
	const [error, report] = useState("");
	const [saving, busy] = useState(false);
	const count = Object.values(filters).filter(Boolean).length;
	const mine = cards.filter((c) => c.format !== "Aria").length;
	function reset() {
		filter(empty);
		search("");
		toggle(false);
	}
	function change(v: string) {
		select(v);
		reset();
	}
	async function favorite(item: Card) {
		report("");
		busy(true);
		try {
			const res = await fetch("/api/library", {
				method: "POST",
				headers: {
					"X-Practice-Scope": partition,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ id: item.id, favorite: !item.favorite }),
			});
			if (!res.ok) throw Error();
			set(
				cards.map((c) =>
					c.id === item.id ? { ...c, favorite: !c.favorite } : c,
				),
			);
		} catch {
			report("Chưa lưu được yêu thích. Kiểm tra mạng rồi thử lại.");
		} finally {
			busy(false);
		}
	}
	const matching = cards.filter(
		(c) =>
			(c.format === "Aria") === (tab === "built") &&
			(!only || c.favorite) &&
			[c.title, c.author, c.skill, c.style]
				.flatMap((text) => [text, tr(text)])
				.join(" ")
				.toLocaleLowerCase("vi")
				.includes(query.trim().toLocaleLowerCase("vi")) &&
			(!filters.mood || filters.mood === c.mood) &&
			(!filters.level || filters.level === c.level) &&
			(!filters.style || filters.style === c.style) &&
			(!filters.skill || filters.skill === c.skill) &&
			(!filters.time ||
				(filters.time === "short"
					? c.duration < 30
					: filters.time === "medium"
						? c.duration >= 30 && c.duration < 120
						: c.duration >= 120)) &&
			(!filters.recent ||
				(filters.recent === "new" ? !c.latest : Boolean(c.latest))),
	);
	if (filters.recent === "played")
		matching.sort((a, b) => (b.latest ?? 0) - (a.latest ?? 0));
	else if (tab === "built")
		matching.sort(
			(a, b) => shelves.indexOf(a.style) - shelves.indexOf(b.style),
		);
	function field(
		key: keyof typeof empty,
		label: string,
		values?: Record<string, string>,
	) {
		const choices =
			values ??
			Object.fromEntries(
				[
					...new Set(cards.map((c) => c[key as "level" | "style" | "skill"])),
				].map((v) => [v, v]),
			);
		return (
			<div className="grid gap-2">
				{label}
				<Choice
					title={label}
					options={{ all: tr("Tất cả"), ...choices }}
					value={filters[key] || "all"}
					choose={(v) => filter({ ...filters, [key]: v === "all" ? "" : v })}
				/>
			</div>
		);
	}
	return (
		<main className="studio school collection">
			<header>
				<Link href="/" aria-label={tr("Trang chủ")}>
					<Brand />
				</Link>
				<nav>
					<Link href="/learn">
						<BookOpen size={18} />
						{tr("Giáo trình")}
					</Link>
					<Link href="/setup">
						<Piano size={18} />
						{tr("Phòng đàn")}
					</Link>
					<LanguageSwitch />
				</nav>
			</header>
			<div className="row">
				<div>
					<p className="eyebrow">{tr("Bộ sưu tập cá nhân")}</p>
					<h1>{tr("Thư viện nhạc")}</h1>
				</div>
				<Sheet open={open} onOpenChange={show}>
					<SheetTrigger asChild>
						<Button>
							<ArrowUpFromLine size={18} />
							{tr("Nhập bản nhạc")}
						</Button>
					</SheetTrigger>
					<SheetContent className="overflow-y-auto p-6 sm:max-w-lg">
						<SheetTitle>{tr("Nhập bản nhạc")}</SheetTitle>
						<SheetDescription>
							{tr(
								"Chọn tệp MIDI hoặc MusicXML tối đa 2 MB. Chỉ bạn có quyền mở bản đã lưu.",
							)}
						</SheetDescription>
						<Importer partition={partition} cancel={() => show(false)} />
					</SheetContent>
				</Sheet>
			</div>
			{target && (
				<GoalSheet
					card={target}
					partition={partition}
					goal={goal}
					topics={topics}
					close={() => aim(null)}
				/>
			)}
			{goal && (
				<Button
					data-private={personal(goal.piece) || undefined}
					variant="outline"
					onClick={() => aim(cards.find((c) => c.id === goal.piece) ?? null)}
				>
					{tr(`Mục tiêu · ${goal.title} · Ô ${goal.a}–${goal.b}`)}
				</Button>
			)}
			<Tabs value={tab} onValueChange={change}>
				<div className="row shelf">
					<TabsList aria-label={tr("Nguồn bản nhạc")}>
						<TabsTrigger value="built">
							{tr(`Có sẵn · ${cards.length - mine}`)}
						</TabsTrigger>
						<TabsTrigger value="mine">{tr(`Của tôi · ${mine}`)}</TabsTrigger>
					</TabsList>
					<Input
						type="search"
						aria-label={tr("Tìm bản nhạc")}
						placeholder={tr("Tìm bài, tác giả, kỹ thuật…")}
						className="min-w-44 flex-1"
						value={query}
						onChange={(e) => search(e.target.value)}
					/>
					<Button
						variant="outline"
						aria-pressed={only}
						onClick={() => toggle(!only)}
					>
						<Star size={17} fill={only ? "currentColor" : "none"} />
						{tr("Yêu thích")}
					</Button>
					<Sheet>
						<SheetTrigger asChild>
							<Button variant="outline">
								<SlidersHorizontal size={17} />
								{tr(`Bộ lọc${count ? ` · ${count}` : ""}`)}
							</Button>
						</SheetTrigger>
						<SheetContent className="p-6 overflow-y-auto">
							<SheetTitle>{tr("Bộ lọc")}</SheetTitle>
							<SheetDescription>
								{tr(`${matching.length} bản nhạc phù hợp`)}
							</SheetDescription>
							{tab === "built" &&
								field(
									"mood",
									tr("Sắc thái"),
									Object.fromEntries(
										["Trầm lắng", "Phiêu lưu", "Hùng tráng", "Cao trào"].map(
											(s) => [s, s],
										),
									),
								)}
							{field("level", tr("Độ khó"))}
							{field("style", tr("Phong cách"))}
							{field("skill", tr("Kỹ thuật"))}
							{field("time", tr("Thời lượng"), {
								short: tr("Dưới 30 giây"),
								medium: tr("30 giây đến dưới 2 phút"),
								long: tr("Từ 2 phút"),
							})}
							{field("recent", tr("Lần tập gần nhất"), {
								played: tr("Đã tập · Mới nhất trước"),
								new: tr("Chưa tập"),
							})}
							<Button variant="outline" onClick={reset}>
								{tr("Xóa bộ lọc")}
							</Button>
						</SheetContent>
					</Sheet>
				</div>
				{tab === "built" && (
					<fieldset className="styles">
						<legend className="sr-only">{tr("Chọn nhanh")}</legend>
						{["", ...shelves].map((style) => (
							<Button
								key={style}
								variant="outline"
								aria-pressed={filters.style === style}
								onClick={() => filter({ ...filters, style })}
							>
								{tr(style || "Tất cả")}
							</Button>
						))}
					</fieldset>
				)}
				{error && <p role="alert">{tr(error)}</p>}
				<TabsContent value={tab}>
					{!matching.length ? (
						<section className="instrument grid justify-items-start gap-4">
							<Music2 />
							<h2>
								{tab === "mine" && !mine
									? tr("Thêm bản nhạc đầu tiên")
									: tr("Không tìm thấy bài phù hợp")}
							</h2>
							{tab === "mine" && !mine ? (
								<>
									<p className="lead">
										{tr(
											"Nhạc phim và game còn bản quyền như Oogway Ascends, Optimus hoặc nhạc Liên Minh Huyền Thoại không có sẵn. Bạn có thể nhập tệp MIDI hoặc MusicXML được phép sử dụng để tập tại đây.",
										)}
									</p>
									<Button variant="outline" onClick={() => show(true)}>
										{tr("Chọn tệp của tôi")}
									</Button>
								</>
							) : (
								<>
									<p className="lead">
										{tr(
											"Nhạc phim và game còn bản quyền không có sẵn. Nếu có tệp MIDI hoặc MusicXML được phép sử dụng, bạn có thể nhập để tập.",
										)}
									</p>
									<div className="flex flex-wrap gap-3">
										<Button variant="outline" onClick={reset}>
											{tr("Xóa bộ lọc")}
										</Button>
										<Button variant="outline" onClick={() => show(true)}>
											{tr("Nhập tệp của tôi")}
										</Button>
									</div>
								</>
							)}
						</section>
					) : (
						<div className="pieces">
							{matching.map((c, i) => (
								<article key={c.id} data-private={personal(c.id) || undefined}>
									<div className="row">
										<span className="eyebrow">
											{String(i + 1).padStart(2, "0")} · {tr(c.style)}{" "}
											{c.mood && `· ${tr(c.mood)}`}
										</span>
										<Button
											variant="ghost"
											disabled={saving}
											aria-label={tr(`Yêu thích ${c.title}`)}
											aria-pressed={c.favorite}
											onClick={() => void favorite(c)}
										>
											<Star
												size={20}
												fill={c.favorite ? "currentColor" : "none"}
											/>
										</Button>
									</div>
									<h2>{personal(c.id) ? c.title : tr(c.title)}</h2>
									<p className="text-muted text-sm">
										{tr(c.author)} · {tr(c.level)}
									</p>
									<p className="skill">
										{tr(`${c.skill} · ${c.bars} ô · ${duration(c.duration)}`)}
									</p>
									<div className="row">
										<Link
											className={variants({ variant: "outline" })}
											href={`/practice/${c.id}`}
										>
											<Play size={16} />
											{c.resume
												? tr(`Tập tiếp ô ${c.resume.a}–${c.resume.b}`)
												: tr("Mở phòng luyện")}
										</Link>
										<span className="text-muted text-sm">
											{c.latest
												? tr("Đã tập ") +
													new Date(c.latest).toLocaleDateString(dates, {
														timeZone: "Asia/Ho_Chi_Minh",
													})
												: tr("Chưa tập")}
										</span>
									</div>
									<Button variant="ghost" onClick={() => aim(c)}>
										{goal?.piece === c.id
											? tr("Sửa mục tiêu")
											: tr("Chọn làm mục tiêu")}
									</Button>
									<Accordion type="single" collapsible>
										<AccordionItem value="details">
											<AccordionTrigger>
												{tr("Nguồn và kỹ năng cần có")}
											</AccordionTrigger>
											<AccordionContent>
												<p>{tr(`Kỹ năng · ${c.skill}`)}</p>
												<p>
													{tr(
														`${c.credit} · ${c.count} nốt · Bản ${c.version}`,
													)}
												</p>
												<p>{tr(c.rights)}</p>
												{c.evidence.startsWith("https://") ? (
													<a
														className="lesson-link"
														href={c.evidence}
														target="_blank"
														rel="noreferrer"
													>
														{c.evidence.includes("imslp.org")
															? tr("Đối chiếu ấn bản tại IMSLP")
															: tr("Xem lịch sử bài trên Wikipedia")}
													</a>
												) : (
													<p>{c.evidence}</p>
												)}
												{c.format !== "Aria" && (
													<a
														className="lesson-link"
														href={`/api/arrangements/${c.id}?original=1`}
													>
														<Download size={16} />
														{tr("Tải bản gốc")}
													</a>
												)}
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								</article>
							))}
						</div>
					)}
				</TabsContent>
			</Tabs>
		</main>
	);
}
