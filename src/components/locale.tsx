"use client";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	cookieName,
	type Locale,
	type Tr,
	translator,
} from "@/lib/i18n/translate";

const Context = createContext<{
	locale: Locale;
	tr: Tr;
	choose: (locale: Locale) => void;
}>({ locale: "vi", tr: translator("vi"), choose: () => {} });

export function LocaleProvider({
	initial,
	children,
}: {
	initial: Locale;
	children: ReactNode;
}) {
	const router = useRouter();
	const [locale, set] = useState(initial);
	function choose(next: Locale) {
		const secure = location.protocol === "https:" ? "; Secure" : "";
		// biome-ignore lint/suspicious/noDocumentCookie: Cookie Store is missing in Safari and on plain HTTP.
		document.cookie = `${cookieName}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
		document.documentElement.lang = next;
		set(next);
		// Server-rendered text and the page title follow without losing MIDI.
		router.refresh();
	}
	return (
		<Context.Provider value={{ locale, tr: translator(locale), choose }}>
			{children}
		</Context.Provider>
	);
}
export const useLocale = () => useContext(Context).locale;
export const useTr = () => useContext(Context).tr;

/** Named in the language it switches to, so it can be found from either one. */
export function LanguageSwitch() {
	const { locale, choose } = useContext(Context);
	const next = locale === "vi" ? "en" : "vi";
	return (
		<Button
			variant="ghost"
			lang={next}
			aria-label={
				next === "en" ? "Switch to English" : "Chuyển sang tiếng Việt"
			}
			onClick={() => choose(next)}
		>
			<Languages size={18} />
			{next.toUpperCase()}
		</Button>
	);
}
