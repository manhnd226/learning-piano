"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import {
	Sheet,
	SheetContent,
	SheetTitle,
	SheetDescription,
} from "@/components/ui/sheet";
import { type Card, personal } from "@/lib/library/model";
import { studies, lessonId } from "@/lib/learn/repertoire";
import type { getGoal } from "@/server/goal";
import { useTr } from "@/components/locale";
export type Goal = ReturnType<typeof getGoal>;
const skills = [
	9, 7, 4, 5, 45, 10, 17, 19, 57, 29, 33, 26, 45, 49, 48, 57, 77, 69, 81, 85,
	57, 101, 93, 98, 113, 121, 129, 137, 145, 149, 161, 168,
];
export function GoalSheet({
	card,
	goal,
	topics,
	partition,
	close,
}: {
	card: Card;
	goal: Goal;
	topics: Record<string, string>;
	partition: string;
	close: () => void;
}) {
	const tr = useTr();
	const current = goal?.piece === card.id ? goal : null;
	const recommended = lessonId(
		skills[studies.findIndex((s) => s[0] === card.id)] ?? 0,
	);
	const [lesson, select] = useState(
		current?.lesson ?? (topics[recommended] ? recommended : "choose"),
	);
	const [a, start] = useState(current?.a ?? card.resume?.a ?? 1);
	const [b, end] = useState(
		current?.b ?? card.resume?.b ?? Math.min(2, card.bars),
	);
	const router = useRouter();
	const [busy, set] = useState(false);
	const [error, warn] = useState("");
	const bars = Object.fromEntries(
		Array.from({ length: card.bars }, (_, i) => [String(i + 1), `Ô ${i + 1}`]),
	);
	async function save(remove = false) {
		set(true);
		try {
			const res = await fetch("/api/library", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"X-Practice-Scope": partition,
				},
				body: JSON.stringify({
					goal: remove ? null : { piece: card.id, a, b, lesson },
				}),
			});
			if (!res.ok) throw Error();
			// A full reload would drop the MIDI connection.
			if (remove) {
				router.refresh();
				close();
			} else router.push("/tutor");
		} catch {
			warn("Chưa lưu được. Chọn đoạn có nốt và kiểm tra kết nối.");
			set(false);
		}
	}
	return (
		<Sheet
			open
			onOpenChange={(v) => {
				if (!v && !busy) close();
			}}
		>
			<SheetContent className="overflow-y-auto p-6">
				<SheetTitle>
					{personal(card.id) ? card.title : tr(card.title)}
				</SheetTitle>
				<SheetDescription>
					{topics[recommended]
						? tr(
								`Gợi ý theo kỹ năng của bản phối · ${card.skill}. Bạn có thể đổi bài bổ trợ.`,
							)
						: tr(
								"Chọn kỹ năng bạn muốn cải thiện. Gia sư sẽ dùng lựa chọn này để gợi ý bài tập.",
							)}
				</SheetDescription>
				<div className="grid gap-2">
					{tr("Bài bổ trợ")}
					<Choice
						numericOrder
						title={tr("Bài bổ trợ")}
						options={{ choose: tr("Chọn kỹ năng"), ...topics }}
						value={lesson}
						choose={select}
					/>
				</div>
				<div className="grid grid-cols-2 gap-3">
					<div>
						{tr("Từ ô")}
						<Choice
							title={tr("Bắt đầu đoạn khó")}
							options={bars}
							value={String(a)}
							choose={(v) => {
								start(+v);
								end(Math.max(+v, b));
							}}
						/>
					</div>
					<div>
						{tr("Đến ô")}
						<Choice
							title={tr("Kết thúc đoạn khó")}
							options={bars}
							value={String(b)}
							choose={(v) => {
								end(+v);
								start(Math.min(+v, a));
							}}
						/>
					</div>
				</div>
				<Button disabled={busy || !topics[lesson]} onClick={() => void save()}>
					<Target />
					{tr("Lưu mục tiêu")}
				</Button>
				{current && (
					<Button
						disabled={busy}
						variant="outline"
						onClick={() => void save(true)}
					>
						{tr("Bỏ mục tiêu")}
					</Button>
				)}
				{topics[lesson] && (
					<Link className="lesson-link" href={`/learn/${lesson}`}>
						{tr(`Học bài ${topics[lesson]}`)}
					</Link>
				)}
				<Link
					className="lesson-link"
					href={`/practice/${card.id}?a=${a}&b=${b}`}
				>
					{tr(`Thử đoạn ${a}–${b}`)}
				</Link>
				{error && <p role="alert">{tr(error)}</p>}
			</SheetContent>
		</Sheet>
	);
}
