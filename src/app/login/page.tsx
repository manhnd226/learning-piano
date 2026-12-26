import { redirect } from "next/navigation";
import { configured, currentUser } from "@/server/auth";
import { localMode, googleEnabled } from "@/server/mode";
import { Brand } from "@/components/brand";
import { Landscape } from "@/components/landscape";
import { Login } from "./login";
export const dynamic = "force-dynamic";
export default async function Page({
	searchParams,
}: {
	searchParams: Promise<{ error?: string }>;
}) {
	if (await currentUser()) redirect("/setup");
	return (
		<main className="welcome">
			<div className="scene">
				<Landscape />
			</div>
			<div className="column">
				<Brand />
				<section>
					<h1>Chào bạn trở lại</h1>
					<p className="intro">Đăng nhập để vào phòng tập piano của bạn.</p>
					<Login
						local={localMode()}
						google={googleEnabled()}
						ready={configured()}
						denied={!!(await searchParams).error}
					/>
				</section>
				<footer>
					Aria Piano <span>✦</span> Phòng tập cá nhân
				</footer>
			</div>
		</main>
	);
}
