import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { scope } from "@/server/practice";
import { database } from "@/server/database";
import { findPiece, library } from "@/server/library";
import { Setup } from "../../setup/setup";
export default async function Page({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const user = await currentUser();
	if (!user) redirect("/login");
	const { id } = await params;
	const piece = findPiece(database(), user.id, id);
	if (!piece) notFound();
	const resume = library(database(), user.id).find((item) => item.id === id);
	return (
		<Setup
			piece={piece}
			resume={resume?.resume}
			updated={resume?.latest}
			initial="practice"
			partition={scope(user.id)}
		/>
	);
}
