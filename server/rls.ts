import { AsyncLocalStorage } from "async_hooks";
import { drizzle } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Request, Response, NextFunction } from "express";
import { pool } from "./db";
import * as schema from "@shared/schema";
import type pg from "pg";

type DbWithSchema = NodePgDatabase<typeof schema>;

interface RlsContext {
  db: DbWithSchema;
  client: pg.PoolClient;
}

const rlsStorage = new AsyncLocalStorage<RlsContext>();

export function getRlsDb(): DbWithSchema | null {
  const ctx = rlsStorage.getStore();
  return ctx?.db ?? null;
}

export function rlsMiddleware(req: Request, res: Response, next: NextFunction) {
  const user = req.session?.user;

  if (!user) {
    next();
    return;
  }

  pool.connect().then((client) => {
    const role = user.role;
    const entityId = user.entityId;

    client
      .query("BEGIN")
      .then(() => client.query("SET LOCAL ROLE app_user"))
      .then(() =>
        client.query(
          `SELECT set_config('app.current_user_role', $1, true), set_config('app.current_user_id', $2, true)`,
          [role, entityId]
        )
      )
      .then(() => {
        const scopedDb = drizzle(client as any, { schema });

        let cleaned = false;
        const cleanup = (err?: Error) => {
          if (cleaned) return;
          cleaned = true;
          const method = err ? "ROLLBACK" : "COMMIT";
          client
            .query(method)
            .catch((e: Error) => console.error(`RLS ${method} error:`, e))
            .finally(() => {
              client.release();
            });
        };

        res.on("finish", () => cleanup());
        res.on("close", () => cleanup());
        res.on("error", (err) => cleanup(err));

        rlsStorage.run({ db: scopedDb, client }, () => {
          next();
        });
      })
      .catch((err) => {
        client.query("ROLLBACK").catch(() => {});
        client.release();
        console.error("RLS context setup error:", err);
        res.status(500).json({ message: "Internal server error" });
      });
  }).catch((err) => {
    console.error("RLS pool.connect error:", err);
    res.status(500).json({ message: "Internal server error" });
  });
}

export function serviceRlsContext<T>(fn: (db: DbWithSchema) => Promise<T>): Promise<T> {
  return pool.connect().then((client) => {
    return client
      .query("BEGIN")
      .then(() => client.query("SET LOCAL ROLE app_user"))
      .then(() =>
        client.query(
          `SELECT set_config('app.current_user_role', 'service', true), set_config('app.current_user_id', '', true)`
        )
      )
      .then(() => {
        const scopedDb = drizzle(client as any, { schema });
        return fn(scopedDb);
      })
      .then((result) => {
        return client.query("COMMIT").then(() => {
          client.release();
          return result;
        });
      })
      .catch((err) => {
        client.query("ROLLBACK").catch(() => {});
        client.release();
        throw err;
      });
  });
}
