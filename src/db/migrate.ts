import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

const url = process.env.TURSO_DATABASE_URL ?? "file:./data/oilpeaks.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

async function main() {
  const client = createClient({ url, authToken });
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✓ migrations applied to", url.startsWith("file:") ? url : "(remote Turso)");
  client.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
