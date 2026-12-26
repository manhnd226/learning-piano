import { localMode } from "@/server/mode";
import { auth, configured } from "@/server/auth";
async function handle(req: Request) {
	const route = new URL(req.url).pathname;
	if (
		!(localMode() && route === "/api/auth/sign-in/email") &&
		![
			"/api/auth/sign-in/social",
			"/api/auth/callback/google",
			"/api/auth/sign-out",
			"/api/auth/get-session",
		].includes(route)
	)
		return new Response(null, { status: 404 });
	if (!configured()) return new Response(null, { status: 503 });
	return auth().handler(req);
}
export { handle as GET, handle as POST };
