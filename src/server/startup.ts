import { checkConfig, checkSpace, checkStorage } from "./readiness";
export async function startProduction() {
	try {
		checkConfig(process.env);
		checkSpace("/data/aria.db");
		const { database } = await import("./database");
		const db = database();
		checkStorage(db);
		db.$client
			.transaction(() =>
				db.$client.exec("UPDATE owner_profile SET id=id WHERE 0"),
			)
			.immediate();
	} catch {
		console.error(
			"Không thể khởi động. Kiểm tra cấu hình production, migration, quyền ghi và dung lượng /data.",
		);
		process.exit(1);
	}
}
