"use client";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
// Holds the last chosen port. Its presence means the learner connected before.
const memory = "aria.midi";
function recall() {
	try {
		return localStorage.getItem(memory);
	} catch {
		return null;
	}
}
function remember(id: string) {
	try {
		localStorage.setItem(memory, id);
	} catch {}
}
function useConnection() {
	const [ports, setPorts] = useState<MIDIInput[]>([]);
	const [id, pick] = useState("");
	const selected = ports.find((p) => p.id === id);
	const [message, setMessage] = useState("");
	const [loading, setLoading] = useState(false);
	const access = useRef<MIDIAccess | null>(null);
	const active = useRef(true);
	const reconnect = useRef(async () => {});
	useEffect(() => {
		reconnect.current = async () => {
			if (recall() === null || location.pathname === "/login") return;
			// Reopen only with a permission that is still granted, never prompt.
			const permission = await navigator.permissions
				?.query({ name: "midi" as PermissionName })
				.catch(() => null);
			if (permission?.state === "granted" && active.current && !access.current)
				await open(true);
		};
	});
	useEffect(() => {
		active.current = true;
		void reconnect.current();
		return () => {
			active.current = false;
			if (access.current) access.current.onstatechange = null;
		};
	}, []);
	function choose(next: string) {
		pick(next);
		remember(next);
	}
	const connect = () => open(false);
	async function open(silent: boolean) {
		let quiet = silent;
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
				const saved = recall();
				pick((old) =>
					list.some((x) => x.id === old)
						? old
						: ((
								list.find((x) => x.id === saved) ??
								list.find((x) =>
									/yamaha|ydp|arius|digital piano/i.test(x.name ?? ""),
								) ?? list[0]
							)?.id ?? ""),
				);
				if (list.length) quiet = false;
				setMessage(
					list.length || quiet
						? ""
						: "Chưa thấy cổng MIDI. Hãy bật đàn, kiểm tra cáp USB rồi cắm lại.",
				);
			};
			midi.onstatechange = refresh;
			refresh();
			if (recall() === null) remember("");
		} catch {
			if (silent) return;
			setMessage(
				"Không mở được MIDI. Cho phép trang truy cập thiết bị MIDI trong cài đặt trình duyệt rồi thử lại.",
			);
		} finally {
			setLoading(false);
		}
	}

	return { ports, id, choose, selected, message, loading, connect };
}
type Midi = ReturnType<typeof useConnection>;
const Connection = createContext<Midi | null>(null);
// Lives in the root layout so the piano stays connected between pages.
export function MidiProvider({ children }: { children: ReactNode }) {
	return (
		<Connection.Provider value={useConnection()}>
			{children}
		</Connection.Provider>
	);
}
export function useMidi(): Midi {
	const midi = useContext(Connection);
	if (!midi) throw Error("Thiếu MidiProvider");
	return midi;
}
