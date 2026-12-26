import type { LessonContext } from "./lesson";
import { liveSeconds, type ToolResult } from "./live-tools";
export type LiveHandle = {
	say: (text: string) => void;
	mute: (on: boolean) => void;
};
// `spoken` resolves once the audio already received has finished playing.
export type RunTool = (
	name: unknown,
	args: unknown,
	spoken: () => Promise<void>,
) => Promise<ToolResult>;
type FunctionCall = { id?: string; name?: string; args?: unknown };
type LiveOptions = {
	partition: string;
	lessonContext?: LessonContext;
	assistant?: boolean;
	signal: AbortSignal;
	status: (msg: string) => void;
	transcript?: (line: string) => void;
	caption?: (line: string) => void;
	tool?: RunTool;
	opening?: string;
	ready?: (live: LiveHandle) => void;
};
type Content = {
	interrupted?: boolean;
	turnComplete?: boolean;
	inputTranscription?: { text?: string; finished?: boolean };
	outputTranscription?: { text?: string };
	modelTurn?: { parts?: { inlineData?: { data: string; mimeType: string } }[] };
};
// Two open sessions would hear and answer each other.
let endCurrent: ((message: string) => void) | undefined;
export async function connect({
	partition,
	lessonContext,
	assistant,
	signal,
	status,
	transcript,
	caption,
	tool,
	opening,
	ready,
}: LiveOptions) {
	if (signal.aborted) return;
	let ctx: AudioContext | undefined,
		socket: WebSocket | undefined,
		mic: MediaStream | undefined,
		node: AudioWorkletNode | undefined;
	let stopped = false,
		requestedMic = false,
		muted = false,
		next = 0,
		line = "",
		spokenLine = "",
		turnEnded = true;
	const waiting = new Set<string>();
	const sources = new Set<AudioBufferSourceNode>();
	const interrupt = () => {
		for (const src of sources) src.stop();
		sources.clear();
		next = 0;
	};
	let timeout = setTimeout(() => end("Kết nối quá lâu. Hãy thử lại."), 30000);
	function end(message: string) {
		if (stopped) return;
		stopped = true;
		if (endCurrent === end) endCurrent = undefined;
		clearTimeout(timeout);
		signal.removeEventListener("abort", cancel);
		document.removeEventListener("visibilitychange", hide);
		window.removeEventListener("pagehide", cancel);
		if (node) {
			node.port.onmessage = null;
			node.disconnect();
		}
		mic?.getTracks().forEach((track) => {
			track.onended = null;
			track.stop();
		});
		socket?.close();
		interrupt();
		void ctx?.close();
		if (!signal.aborted) status(message);
	}
	endCurrent?.("Đã chuyển sang phiên Live khác. Mic đã tắt.");
	endCurrent = end;
	const cancel = () => end("Đã tắt mic.");
	const hide = () => {
		if (document.hidden) cancel();
	};
	signal.addEventListener("abort", cancel);
	document.addEventListener("visibilitychange", hide);
	window.addEventListener("pagehide", cancel);
	function receive(content: Content, audio: AudioContext) {
		if (content.interrupted) interrupt();
		if (content.outputTranscription?.text) {
			if (turnEnded) spokenLine = "";
			turnEnded = false;
			spokenLine = (spokenLine + content.outputTranscription.text).slice(-500);
			caption?.(spokenLine.trim());
		}
		if (content.interrupted || content.turnComplete) turnEnded = true;
		if (content.inputTranscription?.text)
			line = (line + content.inputTranscription.text).slice(0, 500);
		if (
			(content.turnComplete || content.inputTranscription?.finished) &&
			line
		) {
			transcript?.(line.trim());
			line = "";
		}
		for (const part of content.modelTurn?.parts ?? []) {
			const blob = part.inlineData;
			if (!blob?.mimeType.startsWith("audio/pcm")) continue;
			const raw = Uint8Array.from(atob(blob.data), (ch) => ch.charCodeAt(0));
			const samples = new Int16Array(raw.buffer);
			const buffer = audio.createBuffer(1, samples.length, 24000);
			buffer.copyToChannel(
				Float32Array.from(samples, (v) => v / 32768),
				0,
			);
			const src = audio.createBufferSource();
			src.buffer = buffer;
			src.connect(audio.destination);
			sources.add(src);
			src.onended = () => sources.delete(src);
			next = Math.max(next, audio.currentTime);
			src.start(next);
			next += buffer.duration;
		}
	}
	const send = (data: unknown) => {
		if (!stopped && socket?.readyState === WebSocket.OPEN)
			socket.send(JSON.stringify(data));
	};
	async function respond(calls: FunctionCall[], audio: AudioContext) {
		const spoken = async () => {
			const left = next - audio.currentTime;
			if (left > 0) await new Promise((done) => setTimeout(done, left * 1000));
		};
		for (const { id } of calls) if (id) waiting.add(id);
		const functionResponses = await Promise.all(
			calls.map(async ({ id, name, args }) => {
				let response: ToolResult = {
					ok: false,
					message: "Không thực hiện được thao tác.",
				};
				try {
					if (tool) response = await tool(name, args, spoken);
				} catch {}
				return { id, name, response };
			}),
		);
		// Skip calls the server cancelled while they were running.
		const kept = functionResponses.filter((r) => r.id && waiting.delete(r.id));
		if (kept.length) send({ toolResponse: { functionResponses: kept } });
	}
	try {
		const audio = new AudioContext({ sampleRate: 16000 });
		ctx = audio;
		await audio.resume();
		if (stopped) return;
		await audio.audioWorklet.addModule("/tutor-mic.js");
		if (stopped) return;
		const res = await fetch("/api/tutor/live-token", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Practice-Scope": partition,
			},
			body: JSON.stringify({ consent: true, lessonContext, assistant }),
			signal,
		});
		const data = await res.json();
		if (stopped) return;
		if (!res.ok || !data.token?.startsWith("auth_tokens/"))
			return end(data.error ?? "Không cấp được phiên Live.");
		if (!Number.isInteger(data.seconds) || data.seconds <= 0)
			return end("Phiên đã hết hạn. Mic đã tắt.");
		const remaining = Math.min(liveSeconds, data.seconds) * 1000;
		const expires = Date.now() + remaining;
		if (remaining < 30000) {
			clearTimeout(timeout);
			timeout = setTimeout(
				() => end("Phiên đã hết hạn. Mic đã tắt."),
				remaining,
			);
		}
		const ws = new WebSocket(
			`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(data.token)}`,
		);
		socket = ws;
		ws.binaryType = "arraybuffer";
		ws.onopen = () => {
			if (!stopped)
				ws.send(
					JSON.stringify({
						setup: {
							model: `models/${data.model}`,
							generationConfig: { responseModalities: ["AUDIO"] },
						},
					}),
				);
		};
		ws.onclose = ws.onerror = () =>
			end("Live đã ngắt hoặc token hết hạn. Mic đã tắt. Bạn có thể tập tiếp.");
		ws.onmessage = async (event) => {
			if (stopped) return;
			try {
				const message = JSON.parse(
					typeof event.data === "string"
						? event.data
						: new TextDecoder().decode(event.data),
				);
				if (message.goAway || message.error || Date.now() >= expires)
					return end("Phiên đã hết hạn. Mic đã tắt.");
				if (message.serverContent && mic) receive(message.serverContent, audio);
				if (message.toolCall?.functionCalls && mic)
					void respond(message.toolCall.functionCalls, audio);
				for (const id of message.toolCallCancellation?.ids ?? [])
					waiting.delete(id);
				if (!message.setupComplete || requestedMic) return;
				requestedMic = true;
				status("Đang chờ quyền mic…");
				const stream = await navigator.mediaDevices.getUserMedia({
					audio: { echoCancellation: true, channelCount: 1 },
				});
				if (stopped || Date.now() >= expires) {
					stream.getTracks().forEach((t) => {
						t.stop();
					});
					return end("Phiên đã hết hạn. Mic đã tắt.");
				}
				mic = stream;
				for (const t of stream.getTracks()) t.onended = cancel;
				const processor = new AudioWorkletNode(audio, "tutor-mic");
				node = processor;
				processor.port.onmessage = ({ data }) => {
					if (Date.now() >= expires)
						return end("Đã hết thời gian Live. Mic đã tắt.");
					if (
						stopped ||
						muted ||
						ws.readyState !== WebSocket.OPEN ||
						ws.bufferedAmount > 64000
					)
						return;
					const encoded = btoa(String.fromCharCode(...new Uint8Array(data)));
					ws.send(
						JSON.stringify({
							realtimeInput: {
								audio: { data: encoded, mimeType: "audio/pcm;rate=16000" },
							},
						}),
					);
				};
				audio.createMediaStreamSource(stream).connect(processor);
				processor.connect(audio.destination);
				clearTimeout(timeout);
				timeout = setTimeout(
					() => end("Đã hết thời gian Live. Mic đã tắt."),
					Math.max(0, expires - Date.now()),
				);
				status("Đang thu âm · Live");
				ready?.({
					say: (text) => send({ realtimeInput: { text } }),
					mute: (on) => {
						if (on && !muted) send({ realtimeInput: { audioStreamEnd: true } });
						muted = on;
					},
				});
				if (opening) send({ realtimeInput: { text: opening } });
			} catch (e) {
				end(
					e instanceof Error && e.name === "NotAllowedError"
						? "Bạn chưa cho phép dùng mic. Hãy kiểm tra quyền trình duyệt."
						: "Không thể nhận âm thanh. Mic đã tắt.",
				);
			}
		};
	} catch {
		end(
			"Không mở được Live. Kiểm tra mạng và hỗ trợ âm thanh của trình duyệt.",
		);
	}
}
