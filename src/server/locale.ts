import { cookies } from "next/headers";
import { cookieName, parseLocale, translator } from "../lib/i18n/translate";
export async function locale() {
	return parseLocale((await cookies()).get(cookieName)?.value);
}
export async function serverTr() {
	return translator(await locale());
}
