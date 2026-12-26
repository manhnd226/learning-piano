import { database } from "@/server/database";
import { plan, update } from "@/server/plan";
import { tutorUser, json } from "@/server/tutor";
export async function GET(request: Request) {
	const user = await tutorUser(request);
	if (user instanceof Response) return user;
	return json(plan(database(), user.id));
}
export async function POST(request: Request) {
	const user = await tutorUser(request);
	if (user instanceof Response) return user;
	const data = update.safeParse(await request.json().catch(() => null));
	if (!data.success) return new Response(null, { status: 400 });
	return json(plan(database(), user.id, data.data));
}
