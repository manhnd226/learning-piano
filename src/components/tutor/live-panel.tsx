"use client";
import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { LessonContext } from "@/lib/tutor/lesson";
import { connect, type LiveHandle, type RunTool } from "@/lib/tutor/live";
import { liveSeconds } from "@/lib/tutor/live-tools";
import { useTr } from "@/components/locale";
export type LiveGuide = {
	opening?: string;
	tool: RunTool;
	quiet: boolean;
	attach: (live: LiveHandle | null) => void;
};
// Asked once per account on this browser, then remembered.
export function useConsent(partition: string) {
	const key = `aria.gemini.${partition}`;
	const [agreed, set] = useState(false);
	useEffect(() => {
		const read = () => {
			try {
				set(localStorage.getItem(key) === "1");
			} catch {}
		};
		read();
		window.addEventListener("aria-consent", read);
		return () => window.removeEventListener("aria-consent", read);
	}, [key]);
	function agree(value: boolean) {
		set(value);
		try {
			if (value) localStorage.setItem(key, "1");
			else localStorage.removeItem(key);
			window.dispatchEvent(new Event("aria-consent"));
		} catch {}
	}
	return [agreed, agree] as const;
}
export function Notice() {
	const tr = useTr();
	return (
		<p className="text-sm leading-6">
			{tr(
				`Ở gói miễn phí, Google có thể dùng nội dung để cải thiện sản phẩm và người đánh giá có thể đọc hoặc nghe nội dung. Không chia sẻ thông tin cá nhân hay bí mật.`,
			)}{" "}
			<a
				className="underline"
				href="https://ai.google.dev/gemini-api/terms"
				target="_blank"
				rel="noreferrer"
			>
				{tr("Điều khoản Gemini")}
			</a>
		</p>
	);
}
export function LivePanel({
	partition,
	disabled,
	transcript,
	lessonContext,
	guide,
	assistant,
	launch,
}: {
	partition: string;
	lessonContext?: LessonContext;
	disabled?: string;
	guide?: LiveGuide;
	assistant?: boolean;
	// Each new value starts a session when the learner has already agreed.
	launch?: number;
	transcript?: (line: string) => void;
}) {
	const tr = useTr();
	const session = useRef<AbortController | null>(null);
	const [agreed, agree] = useConsent(partition);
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
	const begin = useRef(() => {});
	useEffect(() => {
		begin.current = start;
	});
	const ready = Boolean(launch && agreed && !disabled);
	// biome-ignore lint/correctness/useExhaustiveDependencies: launch is the trigger
	useEffect(() => {
		if (!ready) return;
		const timer = setTimeout(() => begin.current(), 0);
		return () => clearTimeout(timer);
	}, [launch, ready]);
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
			{!active && !agreed && (
				<>
					{lessonContext && (
						<p>
							{tr(
								`Gemini nhận tên bài, yêu cầu, vị trí đang tập và số lỗi trong lượt thử. ${
									guide
										? "Kết quả từng bước được gửi trong lúc tập để Gemini chỉ phím, chỉ nút và phát mẫu. "
										: ""
								}Không gửi dữ liệu MIDI.`,
							)}
						</p>
					)}
					{assistant && (
						<p>
							{tr(
								"Khi cần trả lời, Gemini nhận nội dung bài học hoặc nốt của đoạn đang mở, vị trí đang tập, phím vừa bấm nhầm và tên các nút.",
							)}
						</p>
					)}
					<p>
						{tr(
							`Live gửi tiếng mic trực tiếp tới Google và có thể thu cả tiếng đàn. Aria không lưu âm thanh. Phiên tối đa ${liveSeconds / 60} phút.`,
						)}
					</p>
				</>
			)}
			{disabled ? (
				<p>{tr(`${disabled} Hãy dùng hướng dẫn tại máy.`)}</p>
			) : (
				<>
					{!active && !agreed && <Notice />}
					{active && caption && <p>{caption}</p>}
					<div className="flex flex-wrap items-center gap-2">
						<Button
							onClick={() => {
								if (active) return stop();
								agree(true);
								start();
							}}
						>
							{active ? <MicOff /> : <Mic />}
							{active
								? tr("Tắt mic")
								: agreed
									? tr("Bật mic")
									: tr("Đồng ý và bật mic")}
						</Button>
						{guide && live && (
							<Button
								variant="outline"
								aria-pressed={held}
								onClick={() => hold(!held)}
							>
								{held ? tr("Gửi tiếng mic") : tr("Tạm ngưng gửi mic")}
							</Button>
						)}
						<p role="status">
							{live && (quiet || held)
								? tr("Live đang mở · Không gửi tiếng mic")
								: tr(message)}
						</p>
					</div>
				</>
			)}
		</div>
	);
}
