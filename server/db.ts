import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

export const db = drizzle(pool, { schema });

let getRlsDbFn: (() => ReturnType<typeof drizzle<typeof schema>> | null) | null = null;

export function registerRlsProvider(fn: () => ReturnType<typeof drizzle<typeof schema>> | null) {
  getRlsDbFn = fn;
}

export function getDb(): typeof db {
  if (getRlsDbFn) {
    const rlsDb = getRlsDbFn();
    if (rlsDb) return rlsDb as typeof db;
  }
  return db;
}
