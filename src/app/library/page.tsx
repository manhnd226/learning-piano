import { activeLessons } from "@/server/learning";
import { getGoal } from "@/server/goal";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { scope } from "@/server/practice";
import { library } from "@/server/library";
import { Collection } from "./collection";
export const dynamic = "force-dynamic";
export default async function Page() {
	const user = await currentUser();
	if (!user) redirect("/login");
	return (
		<Collection
			topics={Object.fromEntries(
				activeLessons().map((l) => [l.id, `${l.id} · ${l.title}`]),
			)}
			goal={getGoal(database(), user.id)}
			items={library(database(), user.id)}
			partition={scope(user.id)}
		/>
	);
}
