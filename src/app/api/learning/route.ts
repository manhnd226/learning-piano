import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { records, append } from "@/server/learning";
import { scope } from "@/server/practice";
import { entry } from "@/lib/learn/progress";
async function owner(request: Request) {
	const user = await currentUser();
	return user && request.headers.get("x-practice-scope") === scope(user.id)
		? user
		: null;
}
export async function GET(request: Request) {
	const user = await owner(request);
	if (!user) return new Response(null, { status: 401 });
	return Response.json(records(database(), user.id), {
		headers: { "Cache-Control": "private, no-store" },
	});
}
export async function POST(request: Request) {
	const user = await owner(request);
	if (!user) return new Response(null, { status: 401 });
	if (request.headers.get("content-type") !== "application/json")
		return new Response(null, { status: 415 });
	const parsed = entry.safeParse(await request.json().catch(() => null));
	if (!parsed.success || parsed.data.at > Date.now() + 86400000)
		return new Response(null, { status: 400 });
	return new Response(null, {
		status: append(database(), user.id, parsed.data) ? 204 : 409,
	});
}
