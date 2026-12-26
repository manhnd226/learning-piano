import { upload } from "@/server/upload";
export async function POST(request: Request) {
	return upload(request);
}
