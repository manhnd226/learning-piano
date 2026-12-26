import { currentUser } from "./auth";
import { scope } from "./practice";
export async function tutorUser(request: Request) {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	if (request.headers.get("x-practice-scope") !== scope(user.id))
		return new Response(null, { status: 403 });
	if (
		request.method === "POST" &&
		(request.headers.get("origin") !==
			new URL(process.env.BETTER_AUTH_URL ?? request.url).origin ||
			request.headers.get("content-type") !== "application/json")
	)
		return new Response(null, { status: 403 });
	if (Number(request.headers.get("content-length")) > 8192)
		return new Response(null, { status: 413 });
	return user;
}
export const json = (value: unknown, status = 200) =>
	Response.json(value, {
		status,
		headers: { "Cache-Control": "private, no-store" },
	});
