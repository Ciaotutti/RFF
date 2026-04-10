import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

interface PgErrorLike extends Error {
  code?: string;
}

function isConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  const pgErr = err as PgErrorLike;
  return (
    msg.includes("connection terminated") ||
    msg.includes("connection refused") ||
    msg.includes("connection reset") ||
    msg.includes("econnreset") ||
    msg.includes("epipe") ||
    msg.includes("socket hang up") ||
    msg.includes("client has encountered a connection error") ||
    pgErr.code === "57P01" ||
    pgErr.code === "57P03" ||
    pgErr.code === "ECONNREFUSED" ||
    pgErr.code === "ECONNRESET"
  );
}

const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 100;

async function retryOnConnectionError<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt < MAX_RETRIES && isConnectionError(err)) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(
          `[db] Stale connection on attempt ${attempt + 1}/${MAX_RETRIES + 1}, retrying in ${RETRY_BASE_DELAY_MS * (attempt + 1)}ms:`,
          message
        );
        await new Promise((r) => setTimeout(r, RETRY_BASE_DELAY_MS * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw new Error("[db] retryOnConnectionError: unreachable");
}

const rawPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 50,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

rawPool.on("error", (err: Error) => {
  console.error("[db] Idle pool client error — connection removed from pool:", err.message);
});

export const pool: pg.Pool = new Proxy(rawPool, {
  get(target: pg.Pool, prop: string | symbol, receiver: unknown): unknown {
    if (prop === "query") {
      return function retryQuery(
        textOrConfig: string | pg.QueryConfig,
        valuesOrCb?: unknown[] | ((err: Error, result: pg.QueryResult) => void),
        cb?: (err: Error, result: pg.QueryResult) => void,
      ): unknown {
        if (typeof valuesOrCb === "function" || typeof cb === "function") {
          return target.query.call(target, textOrConfig, valuesOrCb, cb);
        }
        return retryOnConnectionError(() =>
          target.query.call(target, textOrConfig, valuesOrCb),
        );
      };
    }

    if (prop === "connect") {
      return function retryConnect(
        cb?: (err: Error, client: pg.PoolClient, done: (release?: boolean) => void) => void,
      ): unknown {
        if (typeof cb === "function") {
          return target.connect.call(target, cb);
        }
        return (async (): Promise<pg.PoolClient> => {
          for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            const client: pg.PoolClient = await target.connect.call(target);
            try {
              await client.query("SELECT 1");
              return client;
            } catch (err) {
              client.release(true);
              if (attempt < MAX_RETRIES && isConnectionError(err)) {
                const message = err instanceof Error ? err.message : String(err);
                console.warn(
                  `[db] Stale client on checkout attempt ${attempt + 1}/${MAX_RETRIES + 1}, acquiring fresh connection:`,
                  message,
                );
                continue;
              }
              throw err;
            }
          }
          throw new Error("[db] retryConnect: unreachable");
        })();
      };
    }

    return Reflect.get(target, prop, receiver);
  },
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
