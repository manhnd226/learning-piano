"use client";
import { useState, useEffect, useRef } from "react";
export function useMidi() {
	const [ports, setPorts] = useState<MIDIInput[]>([]);
	const [id, choose] = useState("");
	const selected = ports.find((p) => p.id === id);
	const [message, setMessage] = useState("");
	const [loading, setLoading] = useState(false);
	const access = useRef<MIDIAccess | null>(null);
	const active = useRef(true);
	useEffect(() => {
		active.current = true;
		return () => {
			active.current = false;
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

	return { ports, id, choose, selected, message, setMessage, loading, connect };
}
