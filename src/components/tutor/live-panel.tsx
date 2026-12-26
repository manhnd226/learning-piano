"use client";
import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { LessonContext } from "@/lib/tutor/lesson";
import { connect, type LiveHandle, type RunTool } from "@/lib/tutor/live";
import { liveSeconds } from "@/lib/tutor/live-tools";
export type LiveGuide = {
	opening: string;
	tool: RunTool;
	quiet: boolean;
	attach: (live: LiveHandle | null) => void;
};
export function Consent({
	checked,
	onChange,
	id,
}: {
	checked: boolean;
	onChange: (v: boolean) => void;
	id: string;
}) {
	return (
		<div className="grid gap-3 text-sm leading-6">
			<p>
				Ở gói miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm và
				người đánh giá có thể đọc hoặc nghe nội dung. Không chia sẻ thông tin cá
				nhân hay bí mật.{" "}
				<a
					className="underline"
					href="https://ai.google.dev/gemini-api/terms"
					target="_blank"
					rel="noreferrer"
				>
					Điều khoản Gemini
				</a>
			</p>
			<div className="flex items-center gap-3">
				<Switch id={id} checked={checked} onCheckedChange={onChange} />
				<label htmlFor={id}>Tôi đồng ý gửi dữ liệu cho Gemini</label>
			</div>
		</div>
	);
}
export function LivePanel({
	partition,
	disabled,
	transcript,
	lessonContext,
	guide,
	assistant,
}: {
	partition: string;
	lessonContext?: LessonContext;
	disabled?: string;
	guide?: LiveGuide;
	assistant?: boolean;
	transcript?: (line: string) => void;
}) {
	const session = useRef<AbortController | null>(null);
	const [consent, agree] = useState(false);
	const [active, set] = useState(false);
	const [message, report] = useState("");
	const [live, setLive] = useState<LiveHandle | null>(null);
	const [caption, setCaption] = useState("");
	const [held, hold] = useState(false);
	const quiet = guide?.quiet ?? false;
	const attach = guide?.attach;
	useEffect(() => () => session.current?.abort(), []);
	useEffect(() => {
		attach?.(live);
		return () => attach?.(null);
	}, [attach, live]);
	useEffect(() => {
		if (!live) return;
		if (quiet || held) {
			live.mute(true);
			return;
		}
		// Let the last note fade before the mic can hear the room again.
		const timer = setTimeout(() => live.mute(false), 600);
		return () => clearTimeout(timer);
	}, [live, quiet, held]);
	function close() {
		setLive(null);
		setCaption("");
		hold(false);
		set(false);
		session.current = null;
	}
	function stop() {
		session.current?.abort();
		close();
		report("Đã tắt mic.");
	}
	function start() {
		if (session.current) return;
		const controller = new AbortController();
		session.current = controller;
		set(true);
		report("Đang kết nối…");
		void connect({
			partition,
			signal: controller.signal,
			lessonContext,
			assistant,
			transcript,
			caption: setCaption,
			tool: guide?.tool,
			opening: guide?.opening,
			ready: setLive,
			status: (text) => {
				report(text);
				if (!text.startsWith("Đang ")) close();
			},
		});
	}
	return (
		<div className="grid gap-4 text-sm leading-6">
			{!active && (
				<>
					{lessonContext && (
						<p>
							Gemini nhận tên bài, yêu cầu, vị trí đang tập và số lỗi trong lượt
							thử.{" "}
							{guide
								? "Kết quả từng bước được gửi trong lúc tập để Gemini chỉ phím, chỉ nút và phát mẫu. "
								: ""}
							Không gửi dữ liệu MIDI.
						</p>
					)}
					{assistant && (
						<p>
							Gemini nhận nội dung bài học hoặc nốt của đoạn đang mở và tên các
							nút trên trang khi cần trả lời.
						</p>
					)}
					<p>
						Live gửi tiếng mic trực tiếp tới Google và có thể thu cả tiếng đàn.
						Aria không lưu âm thanh. Phiên tối đa {liveSeconds / 60} phút.
					</p>
				</>
			)}
			{disabled ? (
				<p>{disabled} Hãy dùng hướng dẫn tại máy.</p>
			) : (
				<>
					{!active && (
						<Consent
							id={assistant ? "assistant-consent" : "live-consent"}
							checked={consent}
							onChange={agree}
						/>
					)}
					{active && caption && <p>Gemini: {caption}</p>}
					<div className="flex flex-wrap items-center gap-2">
						<Button disabled={!consent} onClick={active ? stop : start}>
							{active ? <MicOff /> : <Mic />}
							{active ? "Tắt mic" : "Bật mic và bắt đầu Live"}
						</Button>
						{guide && live && (
							<Button
								variant="outline"
								aria-pressed={held}
								onClick={() => hold(!held)}
							>
								{held ? "Gửi tiếng mic" : "Tạm ngưng gửi mic"}
							</Button>
						)}
						<p role="status">
							{live && (quiet || held)
								? "Live đang mở · Không gửi tiếng mic"
								: message}
						</p>
					</div>
				</>
			)}
		</div>
	);
}
