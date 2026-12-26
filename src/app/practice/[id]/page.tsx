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
	searchParams: Promise<{ coach?: string }>;
	params: Promise<{ id: string }>;
}) {
	const user = await currentUser();
	if (!user) redirect("/login");
	const { id } = await params;
	const piece = findPiece(database(), user.id, id);
	if (!piece) notFound();
	const today =
		(await searchParams).coach === "1" ? plan(database(), user.id) : null;
	const suggestion = today?.piece === id ? today.advice?.settings : undefined;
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
