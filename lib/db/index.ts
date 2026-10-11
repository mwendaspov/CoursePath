import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * One Postgres client per server process. In development, Next.js reloads modules
 * on every change, so the client is kept on globalThis to avoid opening a new pool each time.
 *
 * DATABASE_URL should be Supabase's transaction pooler (port 6543), which doesn't
 * support prepared statements, hence prepare: false.
 *
 * max_pipeline: 0 sends one query at a time per connection. Without it, postgres.js
 * pipelines queries, and a parameterised query (sent as Parse/Describe/Flush, then
 * Bind/Execute/Sync) can be split across two pooled backends when an earlier query
 * finishes in between. The backend is left waiting mid-query and every page hangs.
 * The option works but isn't in postgres.js's types, hence the separate object.
 */
const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function createClient() {
  const options = {
    prepare: false,
    max_pipeline: 0,
    max: process.env.NODE_ENV === "production" ? 5 : 3,
  };
  const sql = postgres(process.env.DATABASE_URL!, options);

  // postgres.js's own begin() only claims its connection when it may pipeline, so it
  // never starts with max_pipeline: 0. Run each transaction on a reserved connection
  // instead. Drizzle only calls begin(fn); nested transactions (savepoints) aren't supported.
  sql.begin = (async (fn: (tx: postgres.ReservedSql) => unknown) => {
    const tx = await sql.reserve();
    try {
      await tx`begin`;
      const result = await fn(tx);
      await tx`commit`;
      return result;
    } catch (err) {
      await tx`rollback`.catch(() => {}); // the connection may already be gone
      throw err;
    } finally {
      tx.release();
    }
  }) as unknown as typeof sql.begin;

  return sql;
}

const client = globalForDb.pg ?? createClient();

if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
