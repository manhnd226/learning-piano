"use client";
import { useEffect, useRef, useState } from "react";
import type { Exercise } from "@/lib/learn/course";
import { targets } from "@/lib/learn/trainer";
import { exerciseXml } from "@/lib/learn/notation";
import { useTr } from "@/components/locale";

export function Notation({ task }: { task: Exercise }) {
	const tr = useTr();
	const ref = useRef<HTMLDivElement>(null);
	const [error, fail] = useState(false);
	useEffect(() => {
		const parent = ref.current;
		if (!parent) return;
		const root = document.createElement("div");
		root.style.width = `${Math.max(450, task.pattern.length * 74, (task.meter ? targets(task).length : 0) * 46)}px`;
		parent.appendChild(root);
		let gone = false;
		async function draw() {
			const { OpenSheetMusicDisplay } = await import("opensheetmusicdisplay");
			if (gone) return;
			const renderer = new OpenSheetMusicDisplay(root, {
				backend: "svg",
				autoResize: false,
				drawTitle: false,
				drawPartNames: false,
				drawingParameters: "compacttight",
				stretchLastSystemLine: true,
			});
			await renderer.load(exerciseXml(task));
			if (gone) return;
			renderer.render();
			const svg = root.querySelector("svg");
			if (!svg) throw Error();
			const { width, height } = svg.getBoundingClientRect();
			svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
			// Dense rhythms scroll sideways on a phone instead of shrinking.
			if (task.meter) svg.style.minWidth = `${Math.round(width * 0.65)}px`;
			root.style.width = "100%";
			root.replaceChildren(svg);
		}
		draw().catch(() => {
			if (!gone) fail(true);
		});
		return () => {
			gone = true;
			root.remove();
		};
	}, [task]);
	return error ? (
		<p>
			{tr(
				"Chưa hiển thị được khuông. Dùng dãy phím hoặc mở bản nhạc để xem lại.",
			)}
		</p>
	) : (
		<div
			role="img"
			aria-label={tr(`Khuông bài tập · ${task.prompt}`)}
			className="study-score"
			ref={ref}
		/>
	);
}
