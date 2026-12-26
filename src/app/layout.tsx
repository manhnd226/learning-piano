import "@fontsource-variable/lora";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "./globals.css";
import type { ReactNode } from "react";
import { MidiProvider } from "@/components/piano/use-midi";
import { Assistant } from "@/components/tutor/assistant";
import { ScreenProvider } from "@/components/tutor/screen";
export const metadata = {
	title: "Aria Piano · Phòng tập cá nhân",
	description: "Tự học piano bằng tiếng Việt với Yamaha YDP-105",
};
export default function Layout({ children }: { children: ReactNode }) {
	return (
		<html lang="vi">
			<body>
				<MidiProvider>
					<ScreenProvider>
						{children}
						<Assistant />
					</ScreenProvider>
				</MidiProvider>
			</body>
		</html>
	);
}
