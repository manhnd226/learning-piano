import { upload } from "@/server/upload";
export async function POST(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	return upload(request, (await params).id);
}
