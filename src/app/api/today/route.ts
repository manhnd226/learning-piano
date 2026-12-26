import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { records, activeLessons } from "@/server/learning";
import { today } from "@/lib/learn/progress";
export async function GET() {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	return Response.json(today(records(database(), user.id), activeLessons()), {
		headers: { "Cache-Control": "private, no-store" },
	});
}
