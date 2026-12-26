"use client";
import Link from "next/link";
import { Control } from "@/components/tutor/control";
import { useEffect, useRef, useState, useMemo } from "react";
import {
	Play,
	Pause,
	RotateCcw,
	SlidersHorizontal,
	Minus,
	Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetDescription,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { usePiano } from "@/components/piano/use-piano";
import { Keyboard } from "@/components/piano/keyboard";
import { offsetKey } from "@/lib/music/calibration";
import { timeline, available, type Piece } from "@/lib/library/model";

import { score as original, label } from "@/lib/practice/score";
import { Player } from "@/lib/practice/player";
import {
	defaults,
	modes,
	names,
	hands,
	patient,
	Round,
	type Settings,
} from "@/lib/practice/engine";
import { preferencesFor, type Attempt } from "@/lib/practice/attempt";
import { Stage, type Paint } from "./stage";
import { useHistory } from "./history";

import { useReportPosition, useReportScreen } from "@/components/tutor/screen";
import { Choice } from "@/components/ui/choice";
const tips = {
	wait: "Nhấn các nốt ở sát phím. Khi có nhiều nốt cùng lúc, hãy chơi đủ nhóm để đi tiếp.",
	flow: "Vạch chạy theo nhịp và dừng ở từng nốt chờ bạn. Nhấn đúng để vạch chạy tiếp, giữ phím đến hết thanh.",
	listen:
		"Nghe trọn hai tay và theo dõi từng ô nhịp. Chế độ này không tính điểm.",
	tempo:
		"Chờ hai tiếng đếm rồi chơi theo vạch. Nếu lỡ một nốt, hãy tiếp tục theo nhịp.",
	stage:
		"Sau hai tiếng đếm, chơi từ đầu đến cuối đoạn. Xem kết quả khi hoàn thành.",
};
export function Practice({
	liveDisabled,
	piece,
	updated,
	resume,
	piano,
	zoom,
	partition,
	device,
}: {
	liveDisabled: string;
	piece?: Piece;
	resume?: Settings;
	updated?: number;
	piano: ReturnType<typeof usePiano>;
	zoom: boolean;
	partition: string;
	device?: string;
}) {
	const score = useMemo(
		() => (piece ? timeline(piece.music) : original),
		[piece],
	);
	const id = piece?.id ?? "binh-minh",
		version = piece?.version ?? 1;
	const valid = useMemo(() => preferencesFor(score), [score]);
	const allowed = available(score);
	const max = Math.round(score.measures[0].bpm),
		min = Math.ceil(max / 2);
	const bars = Object.fromEntries(
		score.measures.map((_, i) => [i + 1, `Ô ${i + 1}`]),
	);
	const { onPause, onInput } = piano;
	const key = `aria.${id}.${version}.${partition}`;
	const [s, set] = useState<Settings>({
		...defaults,
		b: score.measures.length,
		bpm: max,
		hand: id === "binh-minh" ? "P" : "both",
		staff: Boolean(score.xml),
	});
	const [ready, enable] = useState(false);
	const [state, status] = useState<"idle" | "playing" | "paused" | "done">(
		"idle",
	);
	const playing = state === "playing";
	const [result, save] = useState<Attempt | null>(null);
	const [message, notify] = useState("");
	const [bar, mark] = useState(1);
	const [hint, suggest] = useState("");
	const source = useRef(device);
	const player = useRef<Player | null>(null);
	const paint = useRef<Paint>(() => {});
	// Waiting for a note has no time pressure, so the learner can ask while playing.
	useReportScreen({
		from: s.a,
		to: s.b,
		bar,
		busy: playing && !patient(s.mode),
	});
	const at = useRef(0);
	const wrong = useRef<number>(undefined);
	useReportPosition(() => {
		const round = player.current?.round;
		return {
			tick: Math.max(
				0,
				Math.round(round ? at.current : score.measures[s.a - 1].start),
			),
			hand: s.hand,
			wanted: round && patient(s.mode) ? round.judge.group.map((n) => n.pitch) : undefined,
			wrong: wrong.current,
			keys: piano.state.held,
			said: message || undefined,
		};
	});
	const { history, sync, status: storage } = useHistory(partition, id);
	useEffect(() => {
		try {
			const saved = valid.safeParse(
				resume &&
					(updated ?? 0) >= Number(localStorage.getItem(`${key}.updated`) ?? 0)
					? resume
					: JSON.parse(localStorage.getItem(key) ?? "null"),
			);
			if (saved.success) set(saved.data);
		} catch {}
		enable(true);
	}, [key, valid, resume, updated]);
	useEffect(() => {
		if (!ready) return;
		try {
			localStorage.setItem(key, JSON.stringify(s));
		} catch {}
		if (!player.current) {
			const r = new Round(s, score);
			paint.current(r.waiting ? r.tick(0) : r.segment.start, r.clock.rate);
			mark(s.a);
			suggest(
				r.judge.group
					.map((n) => `${n.hand} · ${label(n.pitch, s.names)}`)
					.join("  +  "),
			);
		}
	}, [key, s, ready, score]);
	useEffect(() => {
		onPause.current = () => {
			const p = player.current;
			if (p?.round.clock.running) {
				p.pause();
				status("paused");
			}
		};
		onInput.current = (e) => {
			const p = player.current;
			if (!p) return;
			const { hits, extras } = p.round.judge;
			p.input(e);
			if (p.round.judge.extras > extras && e.kind === "down")
				wrong.current = e.key;
			else if (p.round.judge.hits > hits) wrong.current = undefined;
		};
		return () => {
			player.current?.pause();
			player.current = null;
			onPause.current = null;
			onInput.current = null;
		};
	}, [onPause, onInput]);
	useEffect(() => {
		if (device !== source.current) onPause.current?.();
	}, [device, onPause]);
	const changed = state === "paused" && device !== source.current;
	function reset() {
		player.current?.pause();
		player.current = null;
		wrong.current = undefined;
		piano.release();
		notify("");
		status("idle");
		save(null);
		set({ ...s });
	}
	function change(patch: Partial<Settings>, restart = false) {
		const next = { ...s, ...patch };
		if (restart) reset();
		else player.current?.change(next);
		set(next);
		persist(next);
	}
	const pendingSave = useRef<Settings | null>(null);
	const writing = useRef(false);
	async function persist(settings: Settings) {
		try {
			localStorage.setItem(`${key}.updated`, String(Date.now()));
		} catch {}
		pendingSave.current = settings;
		if (writing.current) return;
		writing.current = true;
		try {
			while (pendingSave.current) {
				const snapshot = pendingSave.current;
				pendingSave.current = null;
				try {
					const response = await fetch("/api/library", {
						method: "POST",
						keepalive: true,
						headers: {
							"Content-Type": "application/json",
							"X-Practice-Scope": partition,
						},
						body: JSON.stringify({ id, settings: snapshot }),
					});
					if (!response.ok) throw Error();
				} catch {
					notify("Đoạn tập chỉ được lưu trên máy này.");
				}
			}
		} finally {
			writing.current = false;
		}
	}

	function start() {
		if (playing) {
			onPause.current?.();
			return;
		}
		if (
			s.mode !== "listen" &&
			!score.notes.some(
				(n) =>
					n.tick < score.measures[s.b - 1].end &&
					n.end > score.measures[s.a - 1].start &&
					(s.hand === "both" || n.hand === s.hand),
			)
		) {
			notify(
				"Đoạn này không có nốt cho tay đã chọn. Đổi tay hoặc chọn lại đoạn A–B.",
			);
			return;
		}
		const audio = piano.audioContext();
		if (!audio) return;
		if (state === "paused" && player.current) {
			status("playing");
			player.current.start();
			return;
		}
		persist(s);
		source.current = device;
		wrong.current = undefined;
		let correction = 0;
		try {
			correction =
				Number(localStorage.getItem(offsetKey(device ?? "touch"))) || 0;
		} catch {}
		save(null);
		notify("");
		status("playing");
		const p: Player = new Player(
			audio,
			{ ...s },
			correction,
			(tick, rate) => {
				paint.current(tick, rate);
				at.current = tick;
				const current = p.round;
				mark(current.bar(tick));
				if (patient(current.settings.mode))
					suggest(
						current.judge.group
							.map(
								(n) => `${n.hand} · ${label(n.pitch, current.settings.names)}`,
							)
							.join("  +  "),
					);
			},
			(text) => notify(text),
			(result, loop) => {
				if (!loop) status("done");
				notify(loop ? "Lượt mới" : "Đã hoàn thành");
				if (!result) return;
				const item: Attempt = {
					clientId: crypto.randomUUID(),
					arrangement: id,
					version,
					source: device ? "midi" : "touch",
					settings: { ...p.round.settings },
					result,
				};
				save(item);
				void sync(item);
			},
			score,
		);
		player.current = p;
		p.start();
	}
	function toggle(
		k: "staff" | "fall" | "loop" | "accompany" | "fingers",
		title: string,
	) {
		return (
			<div className="row option">
				<label htmlFor={k}>{title}</label>
				<Switch
					id={k}
					checked={s[k]}
					disabled={(k === "staff" && !s.fall) || (k === "fall" && !s.staff)}
					onCheckedChange={(v) => change({ [k]: v }, k === "accompany")}
				/>
			</div>
		);
	}
	const r = result?.result;
	const worst = r?.worst;
	return (
		<div className="practice">
			{changed && (
				<p role="alert">
					Nguồn phím đã đổi. Kết nối lại đàn cũ để tiếp tục hoặc chọn Về đầu
					đoạn để tập lượt mới.
				</p>
			)}
			<div className="transport">
				<Button onClick={start} disabled={!ready || piano.paused || changed}>
					{playing ? <Pause /> : <Play />}
					{playing
						? "Tạm dừng"
						: state === "paused"
							? "Tiếp tục"
							: state === "done"
								? "Chơi lại"
								: "Bắt đầu"}
				</Button>
				<Button variant="outline" aria-label="Về đầu đoạn" onClick={reset}>
					<RotateCcw />
				</Button>
				<Choice
					title="Chế độ luyện"
					options={modes}
					value={s.mode}
					choose={(mode) => change({ mode }, true)}
				/>
				<Choice
					title="Chọn tay"
					options={
						Object.fromEntries(
							Object.entries(hands).filter(([k]) => allowed.includes(k)),
						) as typeof hands
					}
					value={s.hand}
					choose={(hand) => change({ hand }, true)}
				/>
				<Sheet
					onOpenChange={(v) => {
						if (v) onPause.current?.();
					}}
				>
					<SheetTrigger asChild>
						<Button variant="outline">
							<SlidersHorizontal />
							Tùy chỉnh
						</Button>
					</SheetTrigger>
					<SheetContent className="overflow-y-auto p-6">
						<SheetHeader className="p-0 pr-8">
							<SheetTitle>Đoạn tập và gợi ý</SheetTitle>
							<SheetDescription>
								Đổi đoạn, tay, chế độ hoặc phần đệm sẽ bắt đầu lượt mới.
							</SheetDescription>
						</SheetHeader>
						<div className="grid grid-cols-2 gap-3">
							<div>
								Từ A
								<Choice
									title="Từ ô A"
									options={bars}
									value={String(s.a)}
									choose={(v) => change({ a: +v, b: Math.max(+v, s.b) }, true)}
								/>
							</div>
							<div>
								Đến hết B
								<Choice
									title="Đến ô B"
									options={bars}
									value={String(s.b)}
									choose={(v) => change({ b: +v, a: Math.min(+v, s.a) }, true)}
								/>
							</div>
						</div>
						{toggle("loop", "Lặp đoạn A–B")}
						{s.hand !== "both" &&
							s.mode !== "listen" &&
							toggle("accompany", "Đệm tay còn lại")}
						{s.mode !== "stage" && (
							<>
								{toggle("staff", "Khuông nhạc")}
								{toggle("fall", "Nốt rơi")}
								{toggle("fingers", "Số ngón gợi ý")}
								<Choice
									title="Tên nốt"
									value={s.names}
									options={names}
									choose={(names) => change({ names })}
								/>
							</>
						)}
						<div>
							Chiều cao hiển thị · {s.scale}%
							<Slider
								aria-label="Chiều cao hiển thị"
								min={80}
								max={130}
								step={5}
								value={[s.scale]}
								onValueChange={([scale]) => change({ scale })}
							/>
						</div>
						<p className="text-muted text-sm">
							T là tay trái, P là tay phải. Dấu ? nghĩa là chưa phân tay. Số 1
							là ngón cái, số 5 là ngón út. MIDI không xác nhận được ngón tay
							hoặc tư thế.
						</p>
					</SheetContent>
				</Sheet>
			</div>
			<div className="row cue">
				<div>
					Ô {bar} / {s.b} · {s.loop ? "Lặp " : ""}
					{s.a}–{s.b}{" "}
					<span className="text-primary" aria-live="polite">
						{patient(s.mode) && s.names !== "none" && state !== "done"
							? hint
							: ""}{" "}
						{s.mode === "stage" && playing ? "" : message}
					</span>
				</div>
				<div className="flex items-center gap-2 tabular-nums">
					<Button
						variant="ghost"
						aria-label="Giảm BPM"
						disabled={s.bpm <= min}
						onClick={() => change({ bpm: s.bpm - 1 })}
					>
						<Minus />
					</Button>
					<Slider
						className="w-28"
						aria-label="Tốc độ luyện"
						min={min}
						max={max}
						value={[s.bpm]}
						onValueChange={([bpm]) => change({ bpm })}
					/>
					<Button
						variant="ghost"
						aria-label="Tăng BPM"
						disabled={s.bpm >= max}
						onClick={() => change({ bpm: s.bpm + 1 })}
					>
						<Plus />
					</Button>
					{s.bpm} BPM
				</div>
			</div>
			<Stage score={score} settings={s} zoom={zoom} paint={paint} />
			<Keyboard
				key={piano.generation}
				state={piano.state}
				zoom={zoom}
				play={piano.touch}
				painted={piano.painted}
			/>
			<div className="row text-sm text-muted">
				<p>
					{s.mode === "wait" && !s.fall
						? "Đọc nốt tại vạch sáng. Nhấn đủ các nốt cùng cột để đi tiếp."
						: tips[s.mode]}
				</p>
				<span role="status">{storage}</span>
			</div>
			{r && (!playing || s.mode !== "stage") && (
				<div className="row summary" role="status">
					<div>
						<strong className="text-primary">
							{r.accuracy === null
								? "Không có nốt đích"
								: `${r.accuracy}% chính xác`}
						</strong>{" "}
						· {r.hits} đúng · {r.misses} thiếu · {r.extras} thừa
						{r.timing !== null && (
							<p>
								Trung vị lệch nhịp {r.timing} ms · {r.early} sớm · {r.late} muộn
								{r.release !== null ? ` · Lệch độ dài ${r.release} ms` : ""}
							</p>
						)}
					</div>
					{worst && (
						<Button
							variant="outline"
							onClick={() =>
								change({ a: worst, b: worst, mode: "wait", loop: false }, true)
							}
						>
							Tập lại ô {worst}
						</Button>
					)}
				</div>
			)}
			<div className="flex flex-wrap items-center gap-4">
				<Link href="/tutor" className="lesson-link">
					Kế hoạch hôm nay
				</Link>
				<Control
					disabled={liveDisabled}
					partition={partition}
					limits={{ bars: score.measures.length, max, hands: allowed }}
					pause={() => onPause.current?.()}
					apply={(patch) => change(patch, true)}
				/>
			</div>
			{id === "binh-minh" ? (
				<details className="text-sm leading-6">
					<summary className="cursor-pointer py-3 text-primary">
						Cách tập bài Bình minh
					</summary>
					<ol className="list-decimal space-y-2 pl-5 text-muted">
						<li>
							Chọn Nghe mẫu và nhấn Bắt đầu. Mỗi ô có bốn phách. Dòng trên là
							tay phải (P), dòng dưới là tay trái (T).
						</li>
						<li>
							Chọn Chờ đúng nốt và Tay phải. Đặt ngón cái lên Đô giữa (C4), ngay
							bên trái nhóm hai phím đen gần giữa đàn. Đặt bốn ngón còn lại lần
							lượt lên Rê, Mi, Fa, Sol.
						</li>
						<li>
							Chơi nốt sát vạch dưới. Số sau chữ P hoặc T chỉ ngón tay, từ 1 ở
							ngón cái đến 5 ở ngón út. Thanh càng dài thì giữ phím càng lâu.
							Chơi các nốt thẳng hàng cùng lúc.
						</li>
						<li>
							Chọn Chờ nốt theo nhịp để quen nốt dài, nốt ngắn. Vạch chạy đều
							rồi dừng tại nốt kế tiếp cho đến khi bạn nhấn đúng.
						</li>
						<li>
							Thử riêng tay trái, đặt ngón út lên C3. Khi đã quen, chọn Hai tay
							và Theo nhịp ở 40 BPM. Nghe hai tiếng đếm rồi bắt đầu.
						</li>
						<li>
							Mở Tùy chỉnh để lặp một ô khó. Khi chơi đều ở 80 BPM, thử Biểu
							diễn. Điểm chính xác tính theo số nốt đúng chia cho tổng số nốt
							cần chơi và nốt thừa.
						</li>
					</ol>
				</details>
			) : (
				<p className="text-sm text-muted">{piece?.warnings.join(" ")}</p>
			)}
			{history.length > 0 && (
				<details>
					<summary className="cursor-pointer py-3">Các lượt gần nhất</summary>
					{history.map((x) => (
						<p key={x.clientId}>
							{x.source === "touch" ? "Mô phỏng" : "MIDI"} ·{" "}
							{modes[x.settings.mode]} · {hands[x.settings.hand]} · Ô{" "}
							{x.settings.a}–{x.settings.b} · {x.settings.bpm} BPM ·{" "}
							{x.result.accuracy}%
						</p>
					))}
				</details>
			)}
		</div>
	);
}
