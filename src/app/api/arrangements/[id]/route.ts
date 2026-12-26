import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { findPiece } from "@/server/library";
import { arrangements } from "@/server/schema";
import { and, eq } from "drizzle-orm";
export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const owner = await currentUser();
	if (!owner) return new Response(null, { status: 401 });
	const { id } = await params;
	const headers = { "Cache-Control": "private, no-store" };
	if (new URL(request.url).searchParams.has("original")) {
		const row = database()
			.select({ data: arrangements.original, name: arrangements.filename })
			.from(arrangements)
			.where(and(eq(arrangements.id, id), eq(arrangements.owner, owner.id)))
			.get();
		return row
			? new Response(new Uint8Array(row.data), {
					headers: {
						...headers,
						"Content-Type": "application/octet-stream",
						"Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.name)}`,
						"X-Content-Type-Options": "nosniff",
					},
				})
			: new Response(null, { status: 404 });
	}
	const piece = findPiece(database(), owner.id, id);
	return piece
		? Response.json(piece, { headers })
		: new Response(null, { status: 404 });
}
