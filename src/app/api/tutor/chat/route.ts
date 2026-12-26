import { ask } from "@/server/tutor-request";
export function POST(request: Request) {
	return ask(request, "chat");
}
