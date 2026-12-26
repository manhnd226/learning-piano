"use client";
import { useRef, useEffect, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import type { LessonContext } from "@/lib/tutor/lesson";
import { connect } from "@/lib/tutor/live";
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
}: {
	partition: string;
	lessonContext?: LessonContext;
	disabled?: string;
	transcript?: (line: string) => void;
}) {
	const session = useRef<AbortController | null>(null);
	const [consent, agree] = useState(false);
	const [active, set] = useState(false);
	const [message, report] = useState("");
	useEffect(() => () => session.current?.abort(), []);
	function stop() {
		if (lessonContext) transcript?.("");
		session.current?.abort();
		session.current = null;
		set(false);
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
			transcript,
			status: (text) => {
				report(text);
				if (!text.startsWith("Đang ")) {
					if (lessonContext) transcript?.("");
					set(false);
					session.current = null;
				}
			},
		});
	}
	return (
		<div className="grid gap-4 text-sm leading-6">
			{lessonContext && (
				<p>
					Khi mở phiên, Gemini nhận tên bài, yêu cầu, vị trí đang tập và số lỗi
					trong lượt thử. Không gửi dữ liệu MIDI. Muốn cập nhật vị trí, hãy mở
					phiên mới.
				</p>
			)}
			<p>
				Live gửi tiếng mic trực tiếp tới Google và có thể thu cả tiếng đàn. Aria
				không lưu âm thanh. Phiên tối đa 3 phút.
			</p>
			{disabled ? (
				<p>{disabled} Hãy dùng hướng dẫn tại máy.</p>
			) : (
				<>
					{!active && (
						<Consent id="live-consent" checked={consent} onChange={agree} />
					)}
					<Button disabled={!consent} onClick={active ? stop : start}>
						{active ? <MicOff /> : <Mic />}
						{active ? "Tắt mic" : "Bật mic và bắt đầu Live"}
					</Button>
					<p role="status">{message}</p>
				</>
			)}
		</div>
	);
}
