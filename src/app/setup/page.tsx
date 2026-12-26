import { availability } from "@/server/gemini";
import { scope } from "@/server/practice";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/auth";
import { Setup } from "./setup";
export const dynamic = "force-dynamic";
export default async function Page() {
	const user = await currentUser();
	if (!user) redirect("/login");
	return (
		<Setup liveDisabled={availability().live} partition={scope(user.id)} />
	);
}
