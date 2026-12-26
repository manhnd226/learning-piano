import { useEffect, useState, useCallback } from "react";
import { set, del, entries } from "idb-keyval";
import type { Attempt } from "@/lib/practice/attempt";

export function useHistory(partition: string, id: string) {
	const [history, update] = useState<Attempt[]>([]);
	const [status, report] = useState("");
	const prefix = `aria.attempt.${partition}.`;
	const sync = useCallback(
		async (latest?: Attempt) => {
			let queued = false;
			try {
				if (latest) {
					try {
						await set(prefix + latest.clientId, latest);
						queued = true;
					} catch {}
				}
				const queue: [string, Attempt][] = await entries<
					string,
					Attempt
				>().catch(() => []);
				if (latest && !queued) queue.push([prefix + latest.clientId, latest]);
				for (const [key, value] of queue) {
					if (typeof key !== "string" || !key.startsWith(prefix)) continue;
					const result = await fetch("/api/attempts", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							"X-Practice-Scope": partition,
						},
						body: JSON.stringify(value),
					});
					if (!result.ok) throw Error();
					await del(key).catch(() => {});
				}
				const response = await fetch(
					id === "binh-minh"
						? "/api/attempts"
						: `/api/attempts?id=${encodeURIComponent(id)}`,
				);
				if (!response.ok) throw Error();
				update(await response.json());
				report(
					latest || queue.some(([key]) => String(key).startsWith(prefix))
						? "Đã lưu"
						: "",
				);
			} catch {
				report(
					latest && !queued
						? "Không lưu được lượt này. Kiểm tra bộ nhớ và mạng."
						: "Chờ đồng bộ · Kiểm tra mạng và đăng nhập lại nếu cần.",
				);
			}
		},
		[partition, prefix, id],
	);
	useEffect(() => {
		const retry = () => void sync();
		retry();
		window.addEventListener("online", retry);
		return () => window.removeEventListener("online", retry);
	}, [sync]);
	return { history, status, sync };
}
