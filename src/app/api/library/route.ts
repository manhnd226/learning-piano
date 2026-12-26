import { setGoal } from "@/server/goal";
import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { findPiece, preference } from "@/server/library";
import { scope } from "@/server/practice";
import { preferencesFor } from "@/lib/practice/attempt";
import { timeline } from "@/lib/library/model";
export async function POST(request: Request) {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	if (request.headers.get("x-practice-scope") !== scope(user.id))
		return new Response(null, { status: 403 });
	const data = await request.json().catch(() => null);
	if (data && typeof data === "object" && Object.hasOwn(data, "goal"))
		return new Response(null, {
			status: setGoal(database(), user.id, data.goal) ? 204 : 400,
		});
	const piece =
		typeof data?.id === "string" && findPiece(database(), user.id, data.id);
	if (!piece) return new Response(null, { status: 404 });
	if (typeof data.favorite === "boolean")
		preference(database(), user.id, piece.id, { favorite: data.favorite });
	else {
		const settings = preferencesFor(timeline(piece.music)).safeParse(
			data.settings,
		);
		if (!settings.success) return new Response(null, { status: 400 });
		preference(database(), user.id, piece.id, {
			settings: JSON.stringify(settings.data),
			updated: Date.now(),
		});
	}
	return new Response(null, { status: 204 });
}
