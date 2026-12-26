import { currentUser } from "./auth";
import { database } from "./database";
import { duplicate, savePiece } from "./library";
import { scope } from "./practice";
import { maxSize, options, parseMusic } from "./import-music";
import { ImportError } from "./parser-types";
export async function upload(request: Request, id?: string) {
	const user = await currentUser();
	if (!user) return new Response(null, { status: 401 });
	if (request.headers.get("x-practice-scope") !== scope(user.id))
		return new Response(null, { status: 403 });
	const fail = (message: string, status = 400) =>
		Response.json({ message }, { status });
	if (!request.body || Number(request.headers.get("content-length")) > maxSize)
		return fail("Chọn tệp nhỏ hơn hoặc bằng 2 MB.", 413);
	try {
		const reader = request.body.getReader(),
			chunks: Uint8Array[] = [];
		let length = 0;
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			length += value.length;
			if (length > maxSize) {
				await reader.cancel();
				return fail("Tệp vượt 2 MB. Hãy chia nhỏ bản nhạc.", 413);
			}
			chunks.push(value);
		}
		const original = Buffer.concat(chunks);
		const filename = decodeURIComponent(
			request.headers.get("x-filename") ?? "",
		);
		const settings = options.parse(
			JSON.parse(decodeURIComponent(request.headers.get("x-options") ?? "{}")),
		);
		const preview = parseMusic(original, filename, settings);
		if (duplicate(database(), user.id, preview.id))
			return fail("Bản này đã có trong Của tôi. Mở lại từ thư viện.", 409);
		if (!id)
			return Response.json(preview, {
				headers: { "Cache-Control": "private, no-store" },
			});
		if (id !== preview.id || !settings.rights)
			return fail("Kiểm tra lại tệp và xác nhận quyền sử dụng.");
		const row = savePiece(
			database(),
			user.id,
			preview,
			settings,
			filename,
			original,
		);
		return row
			? Response.json(row)
			: fail("Tệp đã được nhập. Mở lại từ thư viện.", 409);
	} catch (e) {
		return fail(
			e instanceof ImportError
				? e.message
				: "Không đọc được tệp hoặc lựa chọn. Hãy kiểm tra rồi thử lại.",
		);
	}
}
