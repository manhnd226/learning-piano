import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { records, activeLessons } from "@/server/learning";
import { database } from "@/server/database";
import { scope } from "@/server/practice";
import { versions } from "@/lib/learn/course";
import { Hub } from "./hub";
export async function School({
	view,
	id,
}: {
	view: "home" | "catalog" | "lesson";
	id?: string;
}) {
	const owner = await currentUser();
	if (!owner) redirect("/login");
	const lessons = activeLessons();
	if (view === "lesson" && !lessons.some((l) => l.id === id)) notFound();
	return (
		<Hub
			key={id ?? view}
			view={view}
			id={id}
			revision={versions.indexOf(lessons) + 1}
			initial={records(database(), owner.id)}
			partition={scope(owner.id)}
		/>
	);
}
