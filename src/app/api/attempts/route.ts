import { desc, eq } from "drizzle-orm";
import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { attempts } from "@/server/schema";
import { attempt } from "@/lib/practice/attempt";
import { scope, storeAttempt } from "@/server/practice";
export async function GET() {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	const rows = database()
		.select()
		.from(attempts)
		.where(eq(attempts.userId, user.id))
		.orderBy(desc(attempts.createdAt), desc(attempts.id))
		.limit(5)
		.all();
	return Response.json(
		rows.map((r) => JSON.parse(r.payload)),
		{ headers: { "Cache-Control": "private, no-store" } },
	);
}
export async function POST(request: Request) {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	if (
		request.headers.get("x-practice-scope") !== scope(user.id) ||
		request.headers.get("content-type") !== "application/json"
	)
		return new Response(null, { status: 403 });
	const parsed = attempt.safeParse(await request.json().catch(() => null));
	if (!parsed.success) return new Response(null, { status: 400 });
	return storeAttempt(database(), user.id, parsed.data)
		? Response.json(parsed.data)
		: new Response(null, { status: 409 });
}
