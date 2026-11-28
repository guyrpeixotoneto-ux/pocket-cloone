import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../shared/schema.js";

/** Conexão única. Sem DATABASE_URL o servidor sobe só com as rotas que não usam banco. */
export function conectar(url: string | undefined) {
  if (!url) return { pool: null, db: null };
  const pool = new pg.Pool({ connectionString: url });
  return { pool, db: drizzle(pool, { schema }) };
}

export const { pool, db } = conectar(process.env.DATABASE_URL);
export type Db = NonNullable<ReturnType<typeof conectar>["db"]>;
