// Aplica as migrations de migrations/ (geradas com `npm run db:generate`).
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./db.js";

if (!db || !pool) {
  console.error("Defina DATABASE_URL para migrar.");
  process.exit(1);
}
await migrate(db, { migrationsFolder: "migrations" });
console.log("Migrations aplicadas.");
await pool.end();
