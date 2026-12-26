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
import { Brand } from "@/components/brand";
import { client } from "@/lib/client";
import { note } from "@/lib/midi";
import { Keyboard } from "@/components/piano/keyboard";
import { Metronome } from "@/components/piano/metronome";
import { usePiano } from "@/components/piano/use-piano";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export function Setup({
	initial = "setup",
	partition,
}: {
	initial?: string;
	partition: string;
}) {
	const [ready, setReady] = useState(false);
	const [tab, setTab] = useState(initial);
	const practice = tab === "practice";
	const playing = tab !== "setup";
	const [zoom, setZoom] = useState(initial === "practice");
	const [ports, setPorts] = useState<MIDIInput[]>([]);
	const [id, choose] = useState("");
	const selected = ports.find((p) => p.id === id);
	const piano = usePiano(selected, playing);
	const { state, metrics } = piano;
	const [message, setMessage] = useState("");
	const [loading, setLoading] = useState(false);
	const access = useRef<MIDIAccess | null>(null);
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
			if (access.current) access.current.onstatechange = null;
		};
	}, []);
	async function connect() {
		if (!navigator.requestMIDIAccess) {
			setMessage(
				"Trình duyệt chưa hỗ trợ Web MIDI. Thử Chrome, Edge hoặc MIDIWeb Browser trên iPad và mở trang qua HTTPS hoặc localhost.",
			);
			return;
		}
		setLoading(true);
		try {
			const midi = await navigator.requestMIDIAccess({ sysex: false });
			if (!active.current) return;
			if (access.current) access.current.onstatechange = null;
			access.current = midi;
			const refresh = () => {
				const list = Array.from(midi.inputs.values()).filter(
					(x) => x.state === "connected",
				);
				setPorts(list);
				choose((old) =>
					list.some((x) => x.id === old)
						? old
						: ((
								list.find((x) =>
									/yamaha|ydp|arius|digital piano/i.test(x.name ?? ""),
								) ?? list[0]
							)?.id ?? ""),
				);
				setMessage(
					list.length
						? ""
						: "Chưa thấy cổng MIDI. Hãy bật đàn, kiểm tra cáp USB rồi cắm lại.",
				);
			};
			midi.onstatechange = refresh;
			refresh();
		} catch {
			setMessage(
				"Không mở được MIDI. Cho phép trang truy cập thiết bị MIDI trong cài đặt trình duyệt rồi thử lại.",
			);
		} finally {
			setLoading(false);
		}
	}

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
				<Brand />
				<Button
					variant="ghost"
					onClick={async () => {
						cleanup.current();
						const r = await client.signOut();
						if (!r.error) location.assign("/login");
						else setMessage("Chưa thể đăng xuất. Hãy thử lại.");
					}}
				>
					<LogOut size={17} />
					Đăng xuất
				</Button>
			</header>
			<Tabs
				value={tab}
				onValueChange={(v) => {
					cleanup.current();
					piano.onPause.current?.();
					piano.release();
					piano.toggleMonitor(false);
					if (v === "practice") setZoom(true);
					setTab(v);
					window.history.replaceState(
						null,
						"",
						v === "practice" ? "/practice/binh-minh" : "/setup",
					);
				}}
			>
				<div className="row heading">
					<h1>
						{practice
							? "Bình minh"
							: playing
								? "Chơi tự do"
								: "Kết nối đàn piano"}
					</h1>
					<TabsList aria-label="Chế độ đàn">
						<TabsTrigger value="setup">
							<Cable size={17} />
							Thiết lập
						</TabsTrigger>
						<TabsTrigger value="play">
							<Piano size={17} />
							Chơi tự do
						</TabsTrigger>
						<TabsTrigger value="practice">Luyện tập</TabsTrigger>
					</TabsList>
				</div>
				{practice ? null : playing ? (
					<p className="intro">
						{selected
							? "Chơi trên đàn thật. Bật tiếng web nếu bạn đã tắt loa đàn để tránh nghe hai lần."
							: "Chạm vào phím hoặc dùng ← → và phím cách để thử đàn. Bật tiếng web nếu muốn nghe."}
					</p>
				) : (
					<p className="intro">
						Bật Yamaha YDP-105 và nối cổng USB TO HOST dưới đàn với máy bằng cáp
						USB-C sang USB-B.
					</p>
				)}
				<section className="instrument">
					<div className="row">
						<h2>
							<Piano />
							{playing
								? selected
									? selected.name || "Đàn MIDI"
									: "Đàn mô phỏng"
								: "Tín hiệu MIDI"}
						</h2>
						<div className="flex items-center flex-wrap gap-4">
							{playing && (
								<>
									<div className="option">
										<label htmlFor="zoom">Phóng to</label>
										<Switch
											id="zoom"
											checked={zoom}
											onCheckedChange={(v) => {
												piano.release();
												setZoom(v);
											}}
										/>
									</div>
									<div className="option">
										<label htmlFor="sound">Tiếng web</label>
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
									Đặt lại
								</Button>
							) : (
								<Button
									variant={practice ? "outline" : "default"}
									onClick={connect}
									disabled={!ready || loading}
								>
									<Cable size={19} />
									{loading ? "Đang tìm đàn…" : "Kết nối đàn"}
								</Button>
							)}
						</div>
					</div>
					{ports.length > 0 && (!playing || ports.length > 1) && (
						<>
							<label htmlFor="port">Cổng MIDI</label>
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
					{message && <p role="alert">{message}</p>}
					{piano.error && <p role="alert">{piano.error}</p>}
					{piano.paused && (
						<div className="row paused">
							<span>Đã tạm dừng. Nhả phím và pedal trước khi tiếp tục.</span>
							<Button onClick={piano.resume}>Tiếp tục nhận phím</Button>
						</div>
					)}
					{practice ? (
						<TabsContent value="practice">
							<Practice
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
							{state.held.map(note).join(" · ") ||
								(state.last < 0 ? "Chưa nhấn phím" : "Đã nhả phím")}
						</strong>
						{state.sustained.length > 0 && (
							<span className="text-success">
								Đang ngân · {state.sustained.map(note).join(" · ")}
							</span>
						)}
						<span>Lực phím {state.velocity} / 127</span>
						<span>Pedal {state.pedal ? "đang đạp" : "đã nhả"}</span>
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
							<h2>Thử trên đàn</h2>
							<p className="text-sm text-muted leading-6">
								Tìm nhóm hai phím đen gần giữa đàn. Phím trắng sát bên trái nhóm
								đó là Đô giữa.
							</p>
							{[
								[state.middle, "Tìm Đô giữa (C4)"],
								[
									state.presses > 0 && state.releases === state.presses,
									`Nhấn và nhả phím · ${state.presses} / ${state.releases}`,
								],
								[state.chords > 0, `Giữ ba phím cùng lúc · ${state.chords}`],
								[
									state.pedals > 0 && !state.pedal,
									`Đạp và nhả pedal phải · ${state.pedals}`,
								],
							].map(([done, title]) => (
								<div key={String(title)} className="task">
									<CheckCircle2
										size={18}
										aria-label={done ? "Đã đạt" : "Chưa đạt"}
										className={done ? "text-success" : "text-muted"}
									/>
									{title}
								</div>
							))}
							{metrics.count > 0 && (
								<p className="text-sm text-muted">
									MIDI đến khung hình · P50 {metrics.p50.toFixed(1)} ms · P95{" "}
									{metrics.p95.toFixed(1)} ms ({metrics.count} mẫu)
								</p>
							)}
							<Button variant="ghost" className="px-0" onClick={report}>
								<Download size={16} />
								Tải báo cáo
							</Button>
						</section>
						<section>
							<h2>Kiểm tra micro</h2>
							<p className="intro">
								Tùy chọn cho gia sư giọng nói. Thử trong 10 giây trên thiết bị,
								không lưu hoặc gửi âm thanh.
							</p>
							<Button
								variant="outline"
								disabled={mic === "Đang xin quyền…"}
								onClick={microphone}
							>
								{level >= 0 ? (
									<>
										<MicOff size={18} />
										Dừng thử
									</>
								) : (
									<>
										<Mic size={18} />
										Thử micro
									</>
								)}
							</Button>
							<p className="mt-3 text-sm text-muted" role="status">
								{mic}
							</p>
							{level >= 0 && (
								<progress aria-label="Mức âm" max={100} value={level} />
							)}
						</section>
					</div>
				</TabsContent>
			</Tabs>
		</main>
	);
}
