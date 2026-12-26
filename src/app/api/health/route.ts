import { database } from "@/server/database";
export const dynamic = "force-dynamic";
export function GET() {
	try {
		database().$client.prepare("select id from owner_profile limit 1").get();
		return Response.json({ ok: true });
	} catch {
		return Response.json({ ok: false }, { status: 503 });
	}
}
