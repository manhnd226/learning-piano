"use client";
import { AudioLines, Minus } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { personal } from "@/lib/library/model";
import {
	clearPointer,
	listControls,
	point,
} from "@/lib/tutor/assistant-tools";
import type { LiveHandle, RunTool } from "@/lib/tutor/live";
import { LivePanel } from "./live-panel";
import { currentPosition, useScreen } from "./screen";
import { useTr } from "@/components/locale";

export function Assistant() {
	const path = usePathname();
	return path === "/login" ? null : <Widget path={path} />;
}
function Widget({ path }: { path: string }) {
	const tr = useTr();
	const { busy, held, ...view } = useScreen();
	const [open, show] = useState(false);
	const [active, setActive] = useState(false);
	const [launch, start] = useState(0);
	const [allowed, allow] = useState("");
	const [access, setAccess] = useState<{
		partition: string;
		disabled: string;
	} | null>(null);
	const [error, warn] = useState("");
	const controls = useRef<Element[]>([]);
	const own = personal(path.split("/")[2] ?? "");
	const notes = own && allowed === path;
	const latest = useRef({ path, view, notes, partition: "" });
	useEffect(() => {
		latest.current = {
			path,
			view,
			notes,
			partition: access?.partition ?? "",
		};
	});
	const load = useCallback(async () => {
		warn("");
		try {
			const res = await fetch("/api/tutor/screen");
			if (!res.ok) throw Error();
			setAccess(await res.json());
		} catch {
			warn("Chưa mở được trợ lý. Kiểm tra mạng hoặc đăng nhập lại.");
		}
	}, []);
	useEffect(() => clearPointer, []);
	// Loaded early so the click itself can start the microphone.
	useEffect(() => void load(), [load]);
	function begin() {
		show(true);
		if (!access) void load();
		if (!active) start((n) => n + 1);
	}
	const attach = useCallback((live: LiveHandle | null) => {
		setActive(Boolean(live));
		if (!live) clearPointer();
	}, []);
	const run = useCallback<RunTool>(async (name, args) => {
		if (name === "look_at_screen") {
			const { path, view, notes, partition } = latest.current;
			const { said, ...at } = currentPosition();
			const res = await fetch("/api/tutor/screen", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"X-Practice-Scope": partition,
				},
				body: JSON.stringify({ path, ...view, ...at, notes }),
			});
			const data = await res.json().catch(() => ({}));
			const list = listControls();
			controls.current = list.map((c) => c.el);
			return {
				ok: true,
				message: `${data.text ?? "Chưa có mô tả cho màn hình này."}${
					said ? `\nỨng dụng đang báo: ${said}` : ""
				}\nĐiều khiển:\n${list
					.map((c, i) => `${i + 1}. ${c.text}`)
					.join("\n")}`,
			};
		}
		if (name === "point_at") {
			const id = (args as { id?: unknown } | null)?.id;
			const el = Number.isInteger(id)
				? controls.current[Number(id) - 1]
				: undefined;
			if (!el?.isConnected || !el.checkVisibility())
				return {
					ok: false,
					message: "Nút không còn trên màn hình. Gọi look_at_screen lại.",
				};
			point(el);
			return { ok: true, message: "Đã làm nổi. Chờ người học bấm." };
		}
		return { ok: false, message: "Công cụ không hợp lệ." };
	}, []);
	return (
		<div data-assistant className="assistant">
			<section
				aria-label={tr("Trợ lý AI")}
				hidden={!open}
				className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-lg"
			>
				<div className="flex items-center justify-between gap-3">
					<h2>{tr("Hỏi AI")}</h2>
					<Button
						variant="ghost"
						aria-label={tr("Thu gọn trợ lý")}
						onClick={() => show(false)}
					>
						<Minus size={18} />
					</Button>
				</div>
				{own && (
					<div className="flex items-center gap-3 text-sm">
						<Switch
							id="assistant-notes"
							checked={notes}
							onCheckedChange={(v) => allow(v ? path : "")}
						/>
						<label htmlFor="assistant-notes">
							{tr("Cho AI đọc bản nhạc cá nhân này")}
						</label>
					</div>
				)}
				{error && (
					<p role="alert" className="text-sm">
						{tr(error)}{" "}
						<Button variant="ghost" onClick={() => void load()}>
							{tr("Thử lại")}
						</Button>
					</p>
				)}
				{access ? (
					<LivePanel
						assistant
						launch={launch}
						partition={access.partition}
						disabled={access.disabled}
						guide={{
							tool: run,
							quiet: Boolean(busy || held),
							attach,
						}}
					/>
				) : (
					!error && <p className="text-sm">{tr("Đang mở…")}</p>
				)}
			</section>
			{!open && (!busy || active) && (
				<Button className="rounded-full shadow-lg" onClick={begin}>
					<AudioLines size={18} />
					{active ? tr("Live đang mở") : tr("Hỏi AI")}
				</Button>
			)}
		</div>
	);
}
