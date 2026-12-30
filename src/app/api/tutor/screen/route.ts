import { currentUser } from "@/server/auth";
import { database } from "@/server/database";
import { availability } from "@/server/gemini";
import { scope } from "@/server/practice";
import { describeScreen, screenInput } from "@/server/screen";
import { json, tutorUser } from "@/server/tutor";
import { serverTr } from "@/server/locale";
export async function GET() {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	return json({ partition: scope(user.id), disabled: availability().live });
}
export async function POST(request: Request) {
	const user = await tutorUser(request);
	if (user instanceof Response) return user;
	const input = screenInput.safeParse(await request.json().catch(() => null));
	const text =
		input.success &&
		describeScreen(database(), user.id, input.data, await serverTr());
	return text
		? json({ text })
		: json({ error: "Không đọc được màn hình này." }, 400);
}
