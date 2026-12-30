"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
	Hand,
	Metronome as MetronomeIcon,
	Minus,
	Pause,
	Play,
	Plus,
	RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectTrigger,
	SelectValue,
	SelectContent,
	SelectItem,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ClickTrack, type Pulse } from "@/lib/music/clock";
import { addTap, offset, offsetKey, type Tap } from "@/lib/music/calibration";
import { useTr } from "@/components/locale";

type Props = {
	audioContext: () => AudioContext | null;
	onPause: RefObject<(() => void) | null>;
	disabled: boolean;
	device: string;
};
export function Metronome({ audioContext, onPause, disabled, device }: Props) {
	const tr = useTr();
	const [bpm, setBpm] = useState(80);
	const [meter, setMeter] = useState(4);
	const [accent, setAccent] = useState(true);
	const [countIn, setCountIn] = useState(true);
	const [pulse, setPulse] = useState<Pulse | null>(null);
	const [running, setRunning] = useState(false);
	const track = useRef<ClickTrack | null>(null);
	const position = useRef(0);
	const [taps, setTaps] = useState<Tap[]>([]);
	const [saved, setSaved] = useState<number | null>(null);
	const [warning, setWarning] = useState(false);
	useEffect(() => {
		const pause = () => {
			if (track.current) position.current = Math.max(0, track.current.stop());
			track.current = null;
			setRunning(false);
			setTaps([]);
		};
		onPause.current = pause;
		return () => {
			track.current?.stop();
			onPause.current = null;
		};
	}, [onPause]);
	useEffect(() => {
		try {
			const value = localStorage.getItem(offsetKey(device));
			setSaved(value === null ? null : Number(value));
			setWarning(false);
		} catch {
			setSaved(null);
			setWarning(true);
		}
		setTaps([]);
	}, [device]);
	function start() {
		const ctx = audioContext();
		if (!ctx) return;
		const next = new ClickTrack(ctx, setPulse);
		next.bpm = bpm;
		next.meter = meter;
		next.accent = accent;
		track.current = next;
		next.start(countIn && position.current === 0, position.current);
		setRunning(true);
	}
	function restart() {
		onPause.current?.();
		position.current = 0;
		setPulse(null);
	}
	function tempo(n: number) {
		const speed = Math.max(30, Math.min(240, n));
		setBpm(speed);
		if (track.current) track.current.bpm = speed;
		setTaps([]);
	}
	function tap() {
		const value = track.current?.tap();
		if (!value || value.index < 0) return;
		const list = addTap(taps.length === 8 ? [] : taps, value);
		setTaps(list);
		const result = offset(list);
		if (result !== null) {
			setSaved(result);
			try {
				localStorage.setItem(offsetKey(device), String(result));
				setWarning(false);
			} catch {
				setWarning(true);
			}
		}
	}
	return (
		<section className="tempo">
			<div className="row">
				<h2>
					<MetronomeIcon size={22} />
					{tr("Máy đếm nhịp")}
				</h2>
				<div className="flex items-center gap-3">
					<span className="text-sm text-muted">
						{pulse?.countIn
							? tr("Đếm vào")
							: pulse
								? tr(`Ô nhịp ${Math.floor(pulse.index / meter) + 1}`)
								: tr("Sẵn sàng")}
					</span>
					<ol className="flex gap-2" aria-label={tr("Phách")}>
						{Array.from({ length: meter }, (_, i) => (
							<li
								aria-current={pulse?.beat === i ? "step" : undefined}
								key={String(i)}
								className="beat"
								data-current={pulse?.beat === i}
								data-accent={i === 0 && accent}
							>
								{i + 1}
							</li>
						))}
					</ol>
				</div>
			</div>
			<div className="tempo-grid">
				<div>
					<div className="speed">
						<Button
							variant="outline"
							aria-label={tr("Giảm tốc độ")}
							disabled={bpm <= 30}
							onClick={() => tempo(bpm - 1)}
						>
							<Minus size={18} />
						</Button>
						<div className="flex items-baseline gap-2 justify-center">
							<strong>{bpm}</strong>
							<span>BPM</span>
						</div>
						<Button
							variant="outline"
							aria-label={tr("Tăng tốc độ")}
							disabled={bpm >= 240}
							onClick={() => tempo(bpm + 1)}
						>
							<Plus size={18} />
						</Button>
					</div>
					<Slider
						aria-label={tr("Tốc độ nhịp")}
						min={30}
						max={240}
						value={[bpm]}
						onValueChange={([n]) => tempo(n)}
					/>
					<div className="flex gap-2 mt-2">
						<Button
							className="flex-1"
							disabled={disabled}
							onClick={() => (running ? onPause.current?.() : start())}
						>
							{running ? (
								<>
									<Pause size={17} />
									{tr("Tạm dừng")}
								</>
							) : (
								<>
									<Play size={17} />
									{position.current ? tr("Tiếp tục nhịp") : tr("Bắt đầu")}
								</>
							)}
						</Button>
						<Button
							variant="outline"
							aria-label={tr("Về phách đầu")}
							onClick={restart}
						>
							<RotateCcw size={17} />
						</Button>
					</div>
				</div>
				<div className="options">
					<div className="row">
						<label htmlFor="meter">{tr("Số chỉ nhịp")}</label>
						<Select
							value={String(meter)}
							onValueChange={(v) => {
								restart();
								setMeter(Number(v));
							}}
						>
							<SelectTrigger size="sm" id="meter" className="w-26">
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper" sideOffset={4}>
								{["2", "3", "4"].map((v) => (
									<SelectItem key={v} value={v}>
										{v}/4
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="row">
						<label htmlFor="accent">{tr("Nhấn phách đầu")}</label>
						<Switch
							id="accent"
							checked={accent}
							onCheckedChange={(v) => {
								setAccent(v);
								if (track.current) track.current.accent = v;
							}}
						/>
					</div>
					<div className="row">
						<label htmlFor="count">{tr("Đếm vào một ô")}</label>
						<Switch id="count" checked={countIn} onCheckedChange={setCountIn} />
					</div>
				</div>
				<div className="timing">
					<h3>{tr("Độ lệch khi gõ")}</h3>
					<p>
						{tr(
							"Bật nhịp rồi gõ 8 lần theo tiếng đếm. Kết quả được lưu riêng cho thiết bị này.",
						)}
					</p>
					<Button
						variant="outline"
						disabled={disabled || !running || !pulse || pulse.countIn}
						onPointerDown={(e) => {
							if (e.button === 0) tap();
						}}
						onClick={(e) => {
							if (e.detail === 0) tap();
						}}
					>
						<Hand size={17} />
						{tr(`Gõ theo nhịp · ${taps.length}/8`)}
					</Button>
					<p role="status">
						{saved === null
							? tr("Chưa hiệu chỉnh")
							: saved === 0
								? tr("Đúng nhịp")
								: tr(`Gõ ${saved > 0 ? "muộn" : "sớm"} ${Math.abs(saved)} ms`)}
						{warning ? tr(" · Không lưu được trên trình duyệt") : ""}
					</p>
				</div>
			</div>
		</section>
	);
}
