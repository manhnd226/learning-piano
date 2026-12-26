import { checkStorage } from "@/server/readiness";
import { database } from "@/server/database";
export const dynamic = "force-dynamic";
export function GET() {
	try {
		checkStorage(database());
		return Response.json({ ok: true });
	} catch {
		return Response.json({ ok: false }, { status: 503 });
	}
}
