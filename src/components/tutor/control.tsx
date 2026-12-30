"use client";
import { useState } from "react";
import { AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Sheet,
	SheetTrigger,
	SheetContent,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import { command, type Limits } from "@/lib/tutor/commands";
import type { Settings } from "@/lib/practice/engine";
import { LivePanel } from "./live-panel";
import { useTr } from "@/components/locale";
export function Control({
	partition,
	limits,
	pause,
	apply,
	disabled,
}: {
	partition: string;
	limits: Limits;
	pause: () => void;
	apply: (patch: Partial<Settings>) => void;
	disabled?: string;
}) {
	const tr = useTr();
	const [open, show] = useState(false);
	const [line, write] = useState("");
	const suggestion = command(line, limits);
	return (
		<Sheet
			open={open}
			onOpenChange={(v) => {
				if (v) {
					pause();
					write("");
				}
				show(v);
			}}
		>
			<SheetTrigger asChild>
				<Button variant="outline">
					<AudioLines />
					{tr("Lệnh gia sư")}
				</Button>
			</SheetTrigger>
			<SheetContent className="overflow-y-auto p-6">
				<SheetTitle>{tr("Điều khiển buổi tập")}</SheetTitle>
				<SheetDescription>
					{tr(
						"Đàn đã tạm dừng. Nói khi dùng Live hoặc nhập lệnh. Sau khi xác nhận, lượt mới sẽ bắt đầu khi bạn nhấn Bắt đầu.",
					)}
				</SheetDescription>
				<p className="text-sm leading-6">
					{tr(
						`Thử “đặt ${limits.max} BPM”, “lặp ô 1”, “chọn hai tay” hoặc “bật đếm nhịp”. Phạm vi từ ${Math.ceil(limits.max / 2)} đến ${limits.max} BPM và ô 1 đến ${limits.bars}.`,
					)}
				</p>
				<label htmlFor="command">{tr("Lệnh cần xác nhận")}</label>
				<Input
					id="command"
					value={line}
					onChange={(e) => write(e.target.value)}
					maxLength={120}
				/>
				{line && !suggestion && (
					<p role="alert">
						{tr(
							"Lệnh chưa hợp lệ. Kiểm tra số ô, tốc độ và tay có trong bản phối.",
						)}
					</p>
				)}
				<Button
					disabled={!suggestion}
					onClick={() => {
						if (suggestion) {
							apply(suggestion.patch);
							show(false);
						}
					}}
				>
					{tr(suggestion?.label ?? "Áp dụng lệnh")}
				</Button>
				{open && (
					<LivePanel
						partition={partition}
						transcript={write}
						disabled={disabled}
					/>
				)}
			</SheetContent>
		</Sheet>
	);
}
