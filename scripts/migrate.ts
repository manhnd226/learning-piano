import { openDatabase } from "../src/server/database";
openDatabase().$client.close();
