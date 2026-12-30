import { redirect } from "next/navigation";
import { configured, currentUser } from "@/server/auth";
import { localMode, googleEnabled } from "@/server/mode";
import { Brand } from "@/components/brand";
import { Landscape } from "@/components/landscape";
import { Login } from "./login";
import { LanguageSwitch } from "@/components/locale";
import { serverTr } from "@/server/locale";
export const dynamic = "force-dynamic";
export default async function Page({
	searchParams,
}: {
	searchParams: Promise<{ error?: string }>;
}) {
	if (await currentUser()) redirect("/");
	const tr = await serverTr();
	return (
		<main className="welcome">
			<div className="scene">
				<Landscape />
			</div>
			<div className="column">
				<div className="flex items-center justify-between">
					<Brand />
					<LanguageSwitch />
				</div>
				<section>
					<h1>{tr("Chào bạn trở lại")}</h1>
					<p className="intro">
						{tr("Đăng nhập để vào phòng tập piano của bạn.")}
					</p>
					<Login
						local={localMode()}
						google={googleEnabled()}
						ready={configured()}
						denied={!!(await searchParams).error}
					/>
				</section>
				<footer>
					Aria Piano <span>✦</span> {tr("Phòng tập cá nhân")}
				</footer>
			</div>
		</main>
	);
}
