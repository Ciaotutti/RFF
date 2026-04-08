import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 50,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

const POOL_WARNING_THRESHOLD = 0.8;
let lastPoolWarningTime = 0;
const POOL_WARNING_INTERVAL_MS = 60_000;

export function getPoolStats() {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
    activeCount: pool.totalCount - pool.idleCount,
    maxConnections: 50,
    utilizationPercent: Math.round(((pool.totalCount - pool.idleCount) / 50) * 100),
  };
}

function checkPoolUtilization() {
  const active = pool.totalCount - pool.idleCount;
  const utilization = active / 50;
  if (utilization >= POOL_WARNING_THRESHOLD) {
    const now = Date.now();
    if (now - lastPoolWarningTime > POOL_WARNING_INTERVAL_MS) {
      lastPoolWarningTime = now;
      console.warn(
        `[db] Pool utilization at ${Math.round(utilization * 100)}% — active=${active} idle=${pool.idleCount} waiting=${pool.waitingCount} total=${pool.totalCount}/50`
      );
    }
  }
}

setInterval(checkPoolUtilization, 10_000);

export const db = drizzle(pool, { schema });

type AnyDrizzleDb = ReturnType<typeof drizzle<typeof schema>> | import("drizzle-orm/node-postgres").NodePgDatabase<typeof schema>;

let getRlsDbFn: (() => AnyDrizzleDb | null) | null = null;

export function registerRlsProvider(fn: () => AnyDrizzleDb | null) {
  getRlsDbFn = fn;
}

export function getDb(): typeof db {
  if (getRlsDbFn) {
    const rlsDb = getRlsDbFn();
    if (rlsDb) return rlsDb as typeof db;
  }
  return db;
}
