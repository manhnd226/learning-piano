import { desc, eq, and, sql } from "drizzle-orm";
import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { attempts } from "@/server/schema";
import { timeline } from "@/lib/library/model";
import { findPiece } from "@/server/library";
import { attemptFor } from "@/lib/practice/attempt";
import { scope, storeAttempt } from "@/server/practice";
export async function GET(request: Request) {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	const id = new URL(request.url).searchParams.get("id") ?? "binh-minh";
	const rows = database()
		.select()
		.from(attempts)
		.where(
			and(
				eq(attempts.userId, user.id),
				sql`json_extract(${attempts.payload}, '$.arrangement') = ${id}`,
			),
		)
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
	const data = await request.json().catch(() => null);
	const piece =
		typeof data?.arrangement === "string" &&
		findPiece(database(), user.id, data.arrangement);
	if (!piece) return new Response(null, { status: 400 });
	const parsed = attemptFor(
		timeline(piece.music),
		piece.id,
		piece.version,
	).safeParse(data);
	if (!parsed.success) return new Response(null, { status: 400 });
	return storeAttempt(database(), user.id, parsed.data)
		? Response.json(parsed.data)
		: new Response(null, { status: 409 });
}
