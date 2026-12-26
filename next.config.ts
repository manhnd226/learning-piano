import type { NextConfig } from "next";
const config: NextConfig = {
	output: "standalone",
	devIndicators: false,
	agentRules: false,
	experimental: { agentUpgrade: false },
	serverExternalPackages: ["better-sqlite3"],
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					{
						key: "Permissions-Policy",
						value: "microphone=(self), midi=(self), camera=()",
					},
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
				],
			},
		];
	},
};
export default config;
