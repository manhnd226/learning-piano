"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { set, del, entries } from "idb-keyval";
import { merge, type Entry } from "@/lib/learn/progress";

export function useLearning(initial: Entry[], partition: string) {
	const [events, update] = useState(initial);
	const [message, notify] = useState("Đang đồng bộ…");
	const pending = useRef(new Map<string, Entry>());
	const chain = useRef(Promise.resolve());
	const sync = useCallback(
		(event?: Entry) => {
			const prefix = `aria.learn.${partition}.`;
			const headers = {
				"X-Practice-Scope": partition,
				"Content-Type": "application/json",
			};
			if (event) {
				pending.current.set(event.id, event);
				update((prev) => merge(prev, [event]));
				notify("Đang lưu…");
			}
			// Persist immediately, even when another request is waiting for the network.
			const stored = event
				? set(prefix + event.id, event)
						.then(() => true)
						.catch(() => false)
				: Promise.resolve(true);
			chain.current = chain.current.then(async () => {
				const durable = await stored;
				try {
					const queue = await entries<string, Entry>().catch(
						() => [] as [string, Entry][],
					);
					const batch = merge(
						queue
							.filter(([k]) => typeof k === "string" && k.startsWith(prefix))
							.map(([, e]) => e),
						[...pending.current.values()],
					);
					if (batch.length) update((prev) => merge(prev, batch));
					if (!navigator.onLine) throw Error();
					for (const item of batch) {
						const response = await fetch("/api/learning", {
							method: "POST",
							headers,
							body: JSON.stringify(item),
							signal: AbortSignal.timeout(10000),
						});
						if (!response.ok) throw Error();
						pending.current.delete(item.id);
						await del(prefix + item.id).catch(() => {});
					}
					const response = await fetch("/api/learning", {
						headers,
						signal: AbortSignal.timeout(10000),
					});
					if (!response.ok) throw Error();
					const saved: Entry[] = await response.json();
					update((prev) => merge(prev, saved));
					notify(pending.current.size ? "Đang lưu…" : "Đã đồng bộ");
				} catch {
					notify(
						!durable
							? "Không thể lưu trên máy. Giữ trang mở và thử lại."
							: navigator.onLine
								? "Chưa đồng bộ · Thử lại hoặc đăng nhập lại."
								: "Ngoại tuyến · Chưa đồng bộ",
					);
				}
			});
		},
		[partition],
	);
	useEffect(() => {
		const refresh = () => sync();
		const offline = () => notify("Ngoại tuyến · Chưa đồng bộ");
		refresh();
		window.addEventListener("online", refresh);
		window.addEventListener("offline", offline);
		window.addEventListener("focus", refresh);
		return () => {
			window.removeEventListener("online", refresh);
			window.removeEventListener("offline", offline);
			window.removeEventListener("focus", refresh);
		};
	}, [sync]);
	return { events, message, sync };
}
