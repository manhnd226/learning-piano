"use client";
import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Choice } from "@/components/ui/choice";
import { Switch } from "@/components/ui/switch";
import { voice } from "@/lib/music/sound";
import {
	timeline,
	duration,
	type Mapping,
	type Preview,
} from "@/lib/library/model";
import { useTr } from "@/components/locale";

const names = {
	T: "Tay trái",
	P: "Tay phải",
	"?": "Chưa phân tay",
	off: "Bỏ qua",
};
const levels = ["Nhập môn", "Cơ bản", "Trung cấp", "Nâng cao"];
export function Importer({
	partition,
	cancel,
}: {
	partition: string;
	cancel: () => void;
}) {
	const tr = useTr();
	const picker = useRef<HTMLInputElement>(null);
	const router = useRouter();
	const [file, choose] = useState<File>();
	const [info, update] = useState<Preview>();
	const [error, report] = useState("");
	const [pending, busy] = useState(false);
	const [playing, play] = useState(false);
	const [title, rename] = useState("");
	const [level, grade] = useState("Cơ bản");
	const [style, genre] = useState("Cá nhân");
	const [skill, technique] = useState("Đọc nốt");
	const [rights, confirm] = useState(false);
	const [grid, setGrid] = useState(16);
	const [mapping, map] = useState<Record<string, Mapping>>({});
	const stop = useRef(() => {});
	const request = useRef<AbortController | null>(null);
	useEffect(
		() => () => {
			stop.current();
			request.current?.abort();
		},
		[],
	);
	function listen() {
		stop.current();
		if (playing || !info) return;
		try {
			const ctx = new AudioContext(),
				score = timeline(info.music);
			void ctx.resume();
			const start = ctx.currentTime + 0.08,
				offset = score.milliseconds(score.notes[0].tick);
			let end = 0;
			for (const n of score.notes) {
				const at = (score.milliseconds(n.tick) - offset) / 1000;
				if (at >= 12) break;
				const until = Math.min(
					12,
					(score.milliseconds(n.soundEnd ?? n.end) - offset) / 1000,
				);
				voice(ctx, n.pitch, n.velocity ?? 78, start + at, start + until);
				end = Math.max(end, until);
			}
			play(true);
			const timer = setTimeout(() => stop.current(), end * 1000 + 180);
			stop.current = () => {
				clearTimeout(timer);
				void ctx.close();
				play(false);
				stop.current = () => {};
			};
		} catch {
			report("Không mở được âm thanh. Thử lại trên trình duyệt có Web Audio.");
		}
	}
	async function send(
		input: File,
		assign: Record<string, Mapping>,
		division: number,
		save = false,
	) {
		stop.current();
		report("");
		if (input.size > 2097152) {
			report("Tệp vượt 2 MB. Hãy chia nhỏ bản nhạc.");
			return;
		}
		busy(true);
		const controller = new AbortController();
		request.current = controller;
		try {
			const res = await fetch(
				save ? `/api/imports/${info?.id}/confirm` : "/api/imports",
				{
					method: "POST",
					body: input,
					signal: controller.signal,
					headers: {
						"X-Practice-Scope": partition,
						"X-Filename": encodeURIComponent(input.name),
						"X-Options": encodeURIComponent(
							JSON.stringify({
								mapping: assign,
								grid: division,
								...(save ? { title, rights, level, style, skill } : {}),
							}),
						),
					},
				},
			);
			if (!res.ok) {
				report(
					(await res.json().catch(() => null))?.message ??
						"Không thể nhập. Kiểm tra đăng nhập và tệp.",
				);
				return;
			}
			const result = await res.json();
			if (save) {
				router.push(`/practice/${result.id}`);
				return;
			}
			const preview: Preview = result;
			if (!info || file !== input) rename(preview.title);
			setGrid(division);
			update(preview);
			map(Object.fromEntries(preview.tracks.map((t) => [t.key, t.choice])));
		} catch {
			if (!controller.signal.aborted)
				report("Chưa đọc được tệp. Kiểm tra mạng và thử lại.");
		} finally {
			busy(false);
		}
	}
	return (
		<>
			<div>
				<label htmlFor="music-file">
					{tr("Tệp .mid, .midi, .xml hoặc .musicxml")}
				</label>
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						disabled={pending}
						onClick={() => picker.current?.click()}
					>
						{tr("Chọn tệp")}
					</Button>
					<span className="truncate text-sm">
						{file?.name ?? tr("Chưa chọn tệp")}
					</span>
				</div>
				<Input
					ref={picker}
					className="hidden"
					id="music-file"
					type="file"
					accept=".mid,.midi,.xml,.musicxml"
					disabled={pending}
					onChange={(e) => {
						const f = e.target.files?.[0];
						update(undefined);
						choose(f);
						confirm(false);
						report("");
						if (f) void send(f, {}, 16);
					}}
				/>
			</div>
			{pending && <p role="status">{tr("Đang kiểm tra bản nhạc…")}</p>}
			{error && <p role="alert">{tr(error)}</p>}
			{info && file && (
				<>
					<div className="grid gap-2">
						<label className="m-0" htmlFor="song-name">
							{tr("Tên bản nhạc")}
						</label>
						<Input
							id="song-name"
							value={title}
							maxLength={120}
							onChange={(e) => rename(e.target.value)}
						/>
					</div>
					<div className="row">
						<span>
							{tr(
								`${info.format} · ${info.music.measures.length} ô · ${info.music.notes.length} nốt · ${duration(info.duration)}`,
							)}
						</span>
						<Button variant="outline" disabled={pending} onClick={listen}>
							{playing ? <Square size={16} /> : <Play size={16} />}
							{playing ? tr("Dừng") : tr("Nghe thử")}
						</Button>
					</div>
					<div>
						<strong>{tr("Chọn phần piano và tay")}</strong>
						<p className="text-sm text-muted mt-1">
							{tr(
								"Khi chưa tách được hai tay, chọn Chưa phân tay để chơi cả hai.",
							)}
						</p>
					</div>
					<fieldset disabled={pending} className="grid gap-3">
						{info.tracks.map((t) => (
							<div key={t.key} className="track-choice">
								<span>{tr(`${t.name} · ${t.count} nốt`)}</span>
								{t.drum ? (
									tr("Đã loại trống")
								) : (
									<Choice
										title={t.name}
										value={mapping[t.key]}
										options={names}
										choose={(v) =>
											void send(file, { ...mapping, [t.key]: v }, grid)
										}
									/>
								)}
							</div>
						))}
						{info.format === "MIDI" && (
							<div className="track-choice">
								{tr("Độ chia khuông ước lượng")}
								<Choice
									title={tr("Độ chia khuông")}
									value={String(grid)}
									options={{ 8: "1/8", 16: "1/16", 32: "1/32" }}
									choose={(v) => void send(file, mapping, +v)}
								/>
							</div>
						)}
					</fieldset>
					<div className="grid gap-1 text-sm text-primary">
						{info.warnings.map((w) => (
							<p key={w}>{tr(w)}</p>
						))}
					</div>
					<div className="track-choice">
						{tr("Độ khó")}
						<Choice
							title={tr("Độ khó")}
							options={Object.fromEntries(levels.map((l) => [l, l]))}
							value={level}
							choose={grade}
						/>
					</div>
					<div className="grid grid-cols-2 gap-3">
						<div>
							<label htmlFor="style">{tr("Phong cách")}</label>
							<Input
								id="style"
								maxLength={50}
								value={style}
								onChange={(e) => genre(e.target.value)}
							/>
						</div>
						<div>
							<label htmlFor="skill">{tr("Kỹ thuật")}</label>
							<Input
								id="skill"
								maxLength={80}
								value={skill}
								onChange={(e) => technique(e.target.value)}
							/>
						</div>
					</div>
					<div className="option">
						<Switch checked={rights} onCheckedChange={confirm} id="license" />
						<label htmlFor="license">
							{tr("Tôi có quyền sử dụng bản nhạc này.")}
						</label>
					</div>
					<Button
						disabled={
							!rights ||
							pending ||
							!title.trim() ||
							!style.trim() ||
							!skill.trim()
						}
						onClick={() => void send(file, mapping, grid, true)}
					>
						{tr("Lưu và mở phòng luyện")}
					</Button>
				</>
			)}
			<Button variant="ghost" onClick={cancel}>
				{tr("Hủy nhập")}
			</Button>
		</>
	);
}
