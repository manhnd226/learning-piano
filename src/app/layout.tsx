import "@fontsource-variable/lora";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "./globals.css";
import type { ReactNode } from "react";
import { MidiProvider } from "@/components/piano/use-midi";
import { Assistant } from "@/components/tutor/assistant";
import { ScreenProvider } from "@/components/tutor/screen";
import { LocaleProvider } from "@/components/locale";
import { locale, serverTr } from "@/server/locale";
export async function generateMetadata() {
	const tr = await serverTr();
	return {
		title: tr("Aria Piano · Phòng tập cá nhân"),
		description: tr("Tự học piano với Yamaha YDP-105"),
	};
}
export default async function Layout({ children }: { children: ReactNode }) {
	const initial = await locale();
	return (
		<html lang={initial}>
			<body>
				<LocaleProvider initial={initial}>
					<MidiProvider>
						<ScreenProvider>
							{children}
							<Assistant />
						</ScreenProvider>
					</MidiProvider>
				</LocaleProvider>
			</body>
		</html>
	);
}
