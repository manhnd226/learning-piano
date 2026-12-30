import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Entry } from "@/lib/learn/progress";
import { lookup } from "@/lib/learn/course";
import { useLocale, useTr } from "@/components/locale";
export function History({ data, total }: { data: Entry[]; total: number }) {
	const tr = useTr();
	const dates = useLocale() === "en" ? "en-GB" : "vi-VN";
	const [limit, more] = useState(6);
	const attempts = data.filter((e) => e.step).reverse();
	return (
		<div className="history">
			{attempts.length === 0 ? (
				<p>{tr("Hoàn thành bài tập đầu tiên để xem kết quả ở đây.")}</p>
			) : (
				attempts.slice(0, limit).map((e) => (
					<div key={e.id} className="row">
						<div>
							{Number(e.lesson) > total ? (
								<span>
									{tr(
										`${e.lesson} · ${lookup(e.lesson, e.version)?.title ?? ""} · Chưa mở ở bản này`,
									)}
								</span>
							) : (
								<Link href={`/learn/${e.lesson}`}>
									{e.lesson} · {tr(lookup(e.lesson, e.version)?.title ?? "")}
								</Link>
							)}
							<p>
								{tr(
									`Bài tập ${e.step} · Bản ${e.version} · ${new Date(
										e.at,
									).toLocaleString(dates, {
										timeZone: "Asia/Ho_Chi_Minh",
										dateStyle: "short",
										timeStyle: "short",
									})}`,
								)}
							</p>
						</div>
						<div>
							<strong className={e.passed ? "text-success" : "text-primary"}>
								{e.passed ? tr("Đạt") : tr("Cần tập lại")}
							</strong>{" "}
							·{" "}
							{e.source === "self"
								? tr("Tự đánh giá")
								: e.source === "midi"
									? "MIDI"
									: tr("Mô phỏng")}
							{e.hits !== null && (
								<p>
									{tr(
										`${e.hits} đúng · ${e.errors} lỗi · ${e.hints ? "Có gợi ý" : "Ẩn gợi ý"}${e.bpm ? ` · ${e.bpm} BPM` : ""}`,
									)}
								</p>
							)}
						</div>
					</div>
				))
			)}
			{limit < attempts.length && (
				<Button variant="outline" onClick={() => more(limit + 10)}>
					{tr("Xem thêm lượt")}
				</Button>
			)}
		</div>
	);
}
