"use client";
import { useEffect, useRef, useState } from "react";
import {
	Cable,
	CheckCircle2,
	LogOut,
	Mic,
	MicOff,
	Piano,
	RotateCcw,
	Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectTrigger,
	SelectValue,
	SelectContent,
	SelectItem,
} from "@/components/ui/select";
import { Practice } from "@/components/practice/practice";
import { type Piece, personal } from "@/lib/library/model";
import type { Settings } from "@/lib/practice/engine";
import Link from "next/link";
import { useMidi } from "@/components/piano/use-midi";
import { Brand } from "@/components/brand";
import { client } from "@/lib/client";
import { note } from "@/lib/midi";
import { Keyboard } from "@/components/piano/keyboard";
import { Metronome } from "@/components/piano/metronome";
import { usePiano } from "@/components/piano/use-piano";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { LanguageSwitch, useTr } from "@/components/locale";

export function Setup({
	liveDisabled,
	piece,
	updated,
	resume,
	initial = "setup",
	partition,
}: {
	liveDisabled: string;
	piece?: Piece;
	resume?: Settings;
	updated?: number;
	initial?: string;
	partition: string;
}) {
	const tr = useTr();
	const [ready, setReady] = useState(false);
	const [tab, setTab] = useState(initial);
	const practice = tab === "practice";
	const playing = tab !== "setup";
	const canZoom = !piece?.music.notes.some((n) => n.pitch < 48 || n.pitch > 72);
	const [zoom, setZoom] = useState(initial === "practice" && canZoom);
	const { ports, id, choose, selected, message, loading, connect } = useMidi();
	const [notice, setNotice] = useState("");
	const piano = usePiano(selected, playing);
	const { state, metrics } = piano;
	const [mic, setMic] = useState("Chưa thử");
	const [level, setLevel] = useState(-1);
	const cleanup = useRef(() => {});
	const active = useRef(true);

	useEffect(() => {
		active.current = true;
		setReady(true);
		function pause() {
			if (document.hidden) {
				cleanup.current();
			}
		}
		document.addEventListener("visibilitychange", pause);
		return () => {
			active.current = false;
			document.removeEventListener("visibilitychange", pause);
			cleanup.current();
		};
	}, []);
	async function microphone() {
		if (level >= 0) {
			cleanup.current();
			return;
		}
		setMic("Đang xin quyền…");
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
			const stop = () =>
				stream.getTracks().forEach((t) => {
					t.stop();
				});
			cleanup.current = stop;
			if (!active.current || document.hidden) {
				stop();
				if (active.current) setMic("Chưa thử");
				return;
			}
			const context = new AudioContext();
			const analyser = context.createAnalyser();
			context.createMediaStreamSource(stream).connect(analyser);
			const buffer = new Uint8Array(analyser.fftSize);
			let peak = 0;
			const interval = setInterval(() => {
				analyser.getByteTimeDomainData(buffer);
				let max = 0;
				for (const x of buffer) max = Math.max(max, Math.abs(x - 128));
				peak = Math.max(max, peak);
				setLevel(Math.min(100, max * 2));
			}, 80);
			const timer = setTimeout(() => cleanup.current(), 10000);
			cleanup.current = () => {
				clearTimeout(timer);
				clearInterval(interval);
				stop();
				void context.close();
				setLevel(-1);
				setMic(peak > 2 ? "Đã nhận âm thanh" : "Chưa nhận được âm thanh");
				cleanup.current = () => {};
			};
			setLevel(0);
			setMic("Hãy nói thử…");
		} catch {
			cleanup.current();
			setMic("Không mở được mic. Kiểm tra quyền truy cập.");
		}
	}
	function report() {
		const url = URL.createObjectURL(
			new Blob(
				[
					JSON.stringify(
						{
							date: new Date(),
							browser: navigator.userAgent,
							connection: selected ? "Web MIDI" : "Mô phỏng",
							renderLatencyMs: metrics,
							cable: "USB-C → USB-B (dự kiến, cần xác nhận)",
							device: selected?.name,
							manufacturer: selected?.manufacturer,
							state,
							mic,
						},
						null,
						2,
					),
				],
				{ type: "application/json" },
			),
		);
		const link = document.createElement("a");
		link.href = url;
		link.download = "aria-midi.json";
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 2000);
	}
	return (
		<main className={practice ? "studio rehearsing" : "studio"}>
			<header>
				<Link href="/" aria-label={tr("Trang chủ")}>
					<Brand />
				</Link>
				<Link className="lesson-link" href="/learn">
					{tr("Giáo trình")}
				</Link>
				<Link href="/library" className="lesson-link">
					{tr("Thư viện")}
				</Link>
				<LanguageSwitch />
				<Button
					variant="ghost"
					onClick={async () => {
						cleanup.current();
						const r = await client.signOut();
						if (!r.error) location.assign("/login");
						else setNotice("Chưa thể đăng xuất. Hãy thử lại.");
					}}
				>
					<LogOut size={17} />
					{tr("Đăng xuất")}
				</Button>
			</header>
			<Tabs
				value={tab}
				onValueChange={(v) => {
					cleanup.current();
					piano.onPause.current?.();
					piano.release();
					piano.toggleMonitor(false);
					if (v === "practice") setZoom(canZoom);
					setTab(v);
					window.history.replaceState(
						null,
						"",
						v === "practice"
							? `/practice/${piece?.id ?? "binh-minh"}`
							: "/setup",
					);
				}}
			>
				<div className="row heading">
					<h1>
						{practice
							? piece && personal(piece.id)
								? piece.title
								: tr(piece?.title ?? "Bình minh")
							: playing
								? tr("Chơi tự do")
								: tr("Kết nối đàn piano")}
					</h1>
					<TabsList aria-label={tr("Chế độ đàn")}>
						<TabsTrigger value="setup">
							<Cable size={17} />
							{tr("Thiết lập")}
						</TabsTrigger>
						<TabsTrigger value="play">
							<Piano size={17} />
							{tr("Chơi tự do")}
						</TabsTrigger>
						<TabsTrigger value="practice">{tr("Luyện tập")}</TabsTrigger>
					</TabsList>
				</div>
				{practice ? null : playing ? (
					<p className="intro">
						{selected
							? tr(
									"Chơi trên đàn thật. Bật tiếng web nếu bạn đã tắt loa đàn để tránh nghe hai lần.",
								)
							: tr(
									"Chạm vào phím hoặc dùng ← → và phím cách để thử đàn. Bật tiếng web nếu muốn nghe.",
								)}
					</p>
				) : (
					<p className="intro">
						{tr(
							"Bật Yamaha YDP-105 và nối cổng USB TO HOST dưới đàn với máy bằng cáp USB-C sang USB-B.",
						)}
					</p>
				)}
				<section className="instrument">
					<div className="row">
						<h2>
							<Piano />
							{playing
								? selected
									? selected.name || tr("Đàn MIDI")
									: tr("Đàn mô phỏng")
								: tr("Tín hiệu MIDI")}
						</h2>
						<div className="flex items-center flex-wrap gap-4">
							{playing && (
								<>
									<div className="option">
										<label htmlFor="zoom">{tr("Phóng to")}</label>
										<Switch
											id="zoom"
											disabled={practice && !canZoom}
											checked={zoom}
											onCheckedChange={(v) => {
												piano.release();
												setZoom(v);
											}}
										/>
									</div>
									<div className="option">
										<label htmlFor="sound">{tr("Tiếng web")}</label>
										<Switch
											id="sound"
											disabled={piano.paused}
											checked={piano.listening}
											onCheckedChange={piano.toggleMonitor}
										/>
									</div>
								</>
							)}
							{selected ? (
								<Button
									variant="outline"
									onClick={() => {
										piano.onPause.current?.();
										piano.reset();
									}}
								>
									<RotateCcw size={16} />
									{tr("Đặt lại")}
								</Button>
							) : (
								<Button
									variant={practice ? "outline" : "default"}
									onClick={connect}
									disabled={!ready || loading}
								>
									<Cable size={19} />
									{loading ? tr("Đang tìm đàn…") : tr("Kết nối đàn")}
								</Button>
							)}
						</div>
					</div>
					{ports.length > 0 && (!playing || ports.length > 1) && (
						<>
							<label htmlFor="port">{tr("Cổng MIDI")}</label>
							<Select value={id} onValueChange={choose}>
								<SelectTrigger id="port">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper" align="start" sideOffset={6}>
									{ports.map((p) => (
										<SelectItem value={p.id} key={p.id}>
											{p.name || p.id}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</>
					)}
					{message && <p role="alert">{tr(message)}</p>}
					{notice && <p role="alert">{tr(notice)}</p>}
					{piano.error && <p role="alert">{tr(piano.error)}</p>}
					{piano.paused && (
						<div className="row paused">
							<span>
								{tr("Đã tạm dừng. Nhả phím và pedal trước khi tiếp tục.")}
							</span>
							<Button onClick={piano.resume}>{tr("Tiếp tục nhận phím")}</Button>
						</div>
					)}
					{practice ? (
						<TabsContent value="practice">
							<Practice
								liveDisabled={liveDisabled}
								piece={piece}
								resume={resume}
								updated={updated}
								device={selected?.id}
								partition={partition}
								zoom={zoom}
								piano={piano}
							/>
						</TabsContent>
					) : (
						<Keyboard
							key={piano.generation}
							state={state}
							zoom={playing && zoom}
							play={piano.touch}
							painted={piano.painted}
						/>
					)}
					<div className="row readings" aria-live="polite">
						<strong>
							{state.held.map((n) => tr(note(n))).join(" · ") ||
								(state.last < 0 ? tr("Chưa nhấn phím") : tr("Đã nhả phím"))}
						</strong>
						{state.sustained.length > 0 && (
							<span className="text-success">
								{tr(`Đang ngân · ${state.sustained.map(note).join(" · ")}`)}
							</span>
						)}
						<span>{tr(`Lực phím ${state.velocity} / 127`)}</span>
						<span>Pedal {state.pedal ? tr("đang đạp") : tr("đã nhả")}</span>
					</div>
				</section>
				<TabsContent
					value="play"
					forceMount
					className="data-[state=inactive]:hidden"
				>
					{!practice && (
						<Metronome
							audioContext={piano.audioContext}
							onPause={piano.onPause}
							disabled={piano.paused}
							device={selected?.id ?? "touch"}
						/>
					)}
				</TabsContent>
				<TabsContent value="setup">
					<div className="panels">
						<section>
							<h2>{tr("Thử trên đàn")}</h2>
							<p className="text-sm text-muted leading-6">
								{tr(
									"Tìm nhóm hai phím đen gần giữa đàn. Phím trắng sát bên trái nhóm đó là Đô giữa.",
								)}
							</p>
							{[
								[state.middle, tr("Tìm Đô giữa (C4)")],
								[
									state.presses > 0 && state.releases === state.presses,
									tr(`Nhấn và nhả phím · ${state.presses} / ${state.releases}`),
								],
								[
									state.chords > 0,
									tr(`Giữ ba phím cùng lúc · ${state.chords}`),
								],
								[
									state.pedals > 0 && !state.pedal,
									tr(`Đạp và nhả pedal phải · ${state.pedals}`),
								],
							].map(([done, title]) => (
								<div key={String(title)} className="task">
									<CheckCircle2
										size={18}
										aria-label={done ? tr("Đã đạt") : tr("Chưa đạt")}
										className={done ? "text-success" : "text-muted"}
									/>
									{title}
								</div>
							))}
							{metrics.count > 0 && (
								<p className="text-sm text-muted">
									{tr(
										`MIDI đến khung hình · P50 ${metrics.p50.toFixed(1)} ms · P95 ${metrics.p95.toFixed(1)} ms (${metrics.count} mẫu)`,
									)}
								</p>
							)}
							<Button variant="ghost" className="px-0" onClick={report}>
								<Download size={16} />
								{tr("Tải báo cáo")}
							</Button>
						</section>
						<section>
							<h2>{tr("Kiểm tra micro")}</h2>
							<p className="intro">
								{tr(
									"Tùy chọn cho gia sư giọng nói. Thử trong 10 giây trên thiết bị, không lưu hoặc gửi âm thanh.",
								)}
							</p>
							<Button
								variant="outline"
								disabled={mic === "Đang xin quyền…"}
								onClick={microphone}
							>
								{level >= 0 ? (
									<>
										<MicOff size={18} />
										{tr("Dừng thử")}
									</>
								) : (
									<>
										<Mic size={18} />
										{tr("Thử micro")}
									</>
								)}
							</Button>
							<p className="mt-3 text-sm text-muted" role="status">
								{tr(mic)}
							</p>
							{level >= 0 && (
								<progress aria-label={tr("Mức âm")} max={100} value={level} />
							)}
						</section>
					</div>
				</TabsContent>
			</Tabs>
		</main>
	);
}
