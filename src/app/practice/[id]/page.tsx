import { defaults } from "@/lib/practice/engine";
import { availability } from "@/server/gemini";
import { plan } from "@/server/plan";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { scope } from "@/server/practice";
import { database } from "@/server/database";
import { findPiece, library } from "@/server/library";
import { Setup } from "../../setup/setup";
export default async function Page({
	params,
	searchParams,
}: {
	searchParams: Promise<{
		coach?: string;
		a?: string;
		b?: string;
		full?: string;
	}>;
	params: Promise<{ id: string }>;
}) {
	const user = await currentUser();
	if (!user) redirect("/login");
	const { id } = await params;
	const piece = findPiece(database(), user.id, id);
	if (!piece) notFound();
	const query = await searchParams;
	const a = query.full === "1" ? 1 : Number(query.a),
		b = query.full === "1" ? piece.music.measures.length : Number(query.b);
	const excerpt =
		Number.isInteger(a) &&
		Number.isInteger(b) &&
		a >= 1 &&
		a <= b &&
		b <= piece.music.measures.length
			? {
					...defaults,
					a,
					b,
					hand: "both" as const,
					mode: query.full === "1" ? ("stage" as const) : ("wait" as const),
					loop: false,
					bpm: Math.round(piece.music.measures[0].bpm),
					staff: !!piece.music.xml,
				}
			: null;
	const today =
		(await searchParams).coach === "1" ? plan(database(), user.id) : null;
	const suggestion =
		excerpt ?? (today?.piece === id ? today.advice?.settings : undefined);
	const resume = library(database(), user.id).find((item) => item.id === id);
	return (
		<Setup
			liveDisabled={availability().live}
			piece={piece}
			resume={suggestion ?? resume?.resume}
			updated={suggestion ? Number.MAX_SAFE_INTEGER : resume?.latest}
			initial="practice"
			partition={scope(user.id)}
		/>
	);
}
