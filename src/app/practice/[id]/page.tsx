import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { scope } from "@/server/practice";
import { Setup } from "../../setup/setup";
export default async function Page({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const user = await currentUser();
	if (!user) redirect("/login");
	if ((await params).id !== "binh-minh") notFound();
	return <Setup initial="practice" partition={scope(user.id)} />;
}
