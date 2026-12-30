"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/client";
import { useTr } from "@/components/locale";

export function Login({
	local,
	google,
	ready,
	denied,
}: {
	local: boolean;
	google: boolean;
	ready: boolean;
	denied: boolean;
}) {
	const tr = useTr();
	const [error, setError] = useState(
		denied
			? "Tài khoản này không có quyền truy cập. Hãy chọn lại tài khoản."
			: "",
	);
	const [mounted, setMounted] = useState(false);
	useEffect(() => setMounted(true), []);
	const [busy, setBusy] = useState(false);
	const [show, setShow] = useState(false);
	async function login(data?: FormData) {
		setBusy(true);
		setError("");
		try {
			const result = data
				? await client.signIn.email({
						email: String(data.get("email")),
						password: String(data.get("password")),
					})
				: await client.signIn.social({
						provider: "google",
						callbackURL: "/",
						errorCallbackURL: "/login?error=denied",
					});
			if (result.error)
				setError(
					"Đăng nhập chưa thành công. Kiểm tra lại tài khoản và thử lại.",
				);
			else if (data) window.location.assign("/");
		} catch {
			setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
		} finally {
			setBusy(false);
		}
	}
	if (!ready)
		return (
			<p role="alert">
				{tr("Chưa cấu hình đăng nhập. Kiểm tra biến môi trường theo README.")}
			</p>
		);
	return (
		<>
			{local && (
				<form
					method="post"
					onSubmit={(e) => {
						e.preventDefault();
						void login(new FormData(e.currentTarget));
					}}
				>
					<label htmlFor="email">Email</label>
					<input
						type="email"
						name="email"
						id="email"
						autoComplete="email"
						required
						placeholder="piano@localhost.test"
					/>
					<label htmlFor="password">{tr("Mật khẩu")}</label>
					<div className="relative">
						<input
							type={show ? "text" : "password"}
							id="password"
							name="password"
							required
							autoComplete="current-password"
							placeholder={tr("Nhập mật khẩu")}
						/>
						<Button
							variant="ghost"
							className="absolute right-0 top-1 px-4"
							aria-label={show ? tr("Ẩn mật khẩu") : tr("Hiện mật khẩu")}
							onClick={() => setShow(!show)}
						>
							{show ? <EyeOff size={19} /> : <Eye size={19} />}
						</Button>
					</div>
					<Button
						className="w-full mt-7 min-h-13"
						type="submit"
						disabled={!mounted || busy}
					>
						{tr("Đăng nhập")} <ArrowRight size={18} />
					</Button>
				</form>
			)}
			{google && (
				<Button
					className="w-full mt-4 min-h-13"
					variant={local ? "outline" : "default"}
					onClick={() => login()}
					disabled={!mounted || busy}
				>
					{tr("Đăng nhập bằng Google")} <ArrowRight size={18} />
				</Button>
			)}
			{error && <p role="alert">{tr(error)}</p>}
			{local && (
				<small>
					{tr("Tài khoản thử được lưu trong")} <code>.env.local</code>
				</small>
			)}
		</>
	);
}
