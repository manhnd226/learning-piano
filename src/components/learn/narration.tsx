"use client";
import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale, useTr } from "@/components/locale";
export function Narration({ text }: { text: string }) {
	const tr = useTr();
	const locale = useLocale();
	const [enabled, toggle] = useState(false);
	const [message, report] = useState("");
	useEffect(() => {
		if (!enabled) return;
		const synth = window.speechSynthesis;
		const voice = synth
			?.getVoices()
			.find(
				(v) =>
					v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === locale,
			);
		if (!voice || !window.SpeechSynthesisUtterance) {
			report(
				"Chưa tìm thấy giọng Việt trên máy. Bạn có thể đọc từng bước bên trên.",
			);
			toggle(false);
			return;
		}
		const line = new SpeechSynthesisUtterance(text);
		line.voice = voice;
		line.lang = voice.lang;
		line.rate = 0.9;
		line.onerror = () => {
			report("Không đọc được hướng dẫn. Hãy kiểm tra giọng Việt trên máy.");
			toggle(false);
		};
		const stop = () => toggle(false);
		window.addEventListener("pagehide", stop);
		document.addEventListener("visibilitychange", stop);
		synth.speak(line);
		return () => {
			window.removeEventListener("pagehide", stop);
			document.removeEventListener("visibilitychange", stop);
			line.onerror = null;
			synth.cancel();
		};
	}, [enabled, text, locale]);
	return (
		<div>
			<Button
				variant="ghost"
				className="px-1"
				aria-pressed={enabled}
				onClick={() => {
					report("");
					toggle(!enabled);
				}}
			>
				{enabled ? <VolumeX size={17} /> : <Volume2 size={17} />}
				{enabled ? tr("Tắt giọng đọc") : tr("Đọc từng bước")}
			</Button>
			{message && (
				<p role="status" className="text-sm text-muted">
					{tr(message)}
				</p>
			)}
		</div>
	);
}
