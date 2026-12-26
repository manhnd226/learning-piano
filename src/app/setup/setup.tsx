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
import { Brand } from "@/components/brand";
import { client } from "@/lib/client";
import { empty, note, receive } from "@/lib/midi";

export function Setup() {
	const [ready, setReady] = useState(false);
	const [state, setState] = useState(empty);
	const [ports, setPorts] = useState<MIDIInput[]>([]);
	const [id, choose] = useState("");
	const selected = ports.find((p) => p.id === id);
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
				setState((s) => ({ ...s, held: [], pedal: false }));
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
	useEffect(() => {
		setState(empty);
		if (!selected) return;
		selected.onmidimessage = (event) => {
			const data = event.data;
			if (data) setState((s) => receive(s, data));
		};
		return () => {
			selected.onmidimessage = null;
			void selected.close();
		};
	}, [selected]);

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
									/yamaha|ydp|digital piano/i.test(x.name ?? ""),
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
							connection: "Web MIDI",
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
		<main className="studio">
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
			<h1>Kết nối đàn piano</h1>
			<p className="intro">
				Bật Yamaha YDP-105 và nối cổng USB TO HOST dưới đàn với máy bằng cáp
				USB-C sang USB-B.
			</p>
			<section className="instrument">
				<div className="row">
					<h2>
						<Piano />
						Tín hiệu MIDI
					</h2>
					{selected ? (
						<Button variant="outline" onClick={() => setState(empty)}>
							<RotateCcw size={16} />
							Đặt lại
						</Button>
					) : (
						<Button onClick={connect} disabled={!ready || loading}>
							<Cable size={19} />
							{loading ? "Đang tìm đàn…" : "Kết nối đàn"}
						</Button>
					)}
				</div>
				{ports.length > 0 && (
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
				<div className="keyboard" aria-hidden="true">
					{Array.from({ length: 88 }, (_, i) => i + 21).map((n) => {
						const black = [1, 3, 6, 8, 10].includes(n % 12);
						return (
							<div
								key={n}
								className={
									(black ? "black " : "white ") +
									(state.held.includes(n) ? "pressed" : "")
								}
							>
								{n === 60 ? "C4" : ""}
							</div>
						);
					})}
				</div>
				<div className="row readings" aria-live="polite">
					<strong>
						{state.held.map(note).join(" · ") ||
							(state.last < 0 ? "Chưa nhấn phím" : "Đã nhả phím")}
					</strong>
					<span>Lực phím {state.velocity} / 127</span>
					<span>Pedal {state.pedal ? "đang đạp" : "đã nhả"}</span>
				</div>
			</section>
			<div className="panels">
				<section>
					<h2>Thử trên đàn</h2>
					<p className="text-sm text-muted leading-6">
						Tìm nhóm hai phím đen gần giữa đàn. Phím trắng sát bên trái nhóm đó
						là Đô giữa.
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
		</main>
	);
}
