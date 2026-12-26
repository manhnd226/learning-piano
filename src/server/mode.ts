export function localMode(env: NodeJS.ProcessEnv = process.env) {
	if (
		env.NODE_ENV === "production" ||
		!["local", "test"].includes(env.APP_ENV ?? "")
	)
		return false;
	return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
		env.BETTER_AUTH_URL ?? "",
	);
}
export function googleEnabled() {
	return Boolean(
		process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
	);
}
