import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { plan } from "@/server/plan";
import { scope } from "@/server/practice";
import { availability } from "@/server/gemini";
import { activeLessons } from "@/server/learning";
import { Tutor } from "./tutor";
export const dynamic = "force-dynamic";
export default async function Page() {
	const user = await currentUser();
	if (!user) redirect("/login");
	const topics = Object.fromEntries(
		activeLessons().map((l) => [l.id, `${l.id} · ${l.title}`]),
	);
	return (
		<Tutor
			initial={plan(database(), user.id)}
			partition={scope(user.id)}
			topics={topics}
			services={availability()}
		/>
	);
}
