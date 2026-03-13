import crypto from "crypto";
import { db as defaultDb } from "../server/db";
import { traders, staffMembers, passwordResetTokens } from "../shared/schema";
import { isNotNull, and, ne, eq, sql } from "drizzle-orm";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function migrateTokens() {
  const database = defaultDb;

  await database.execute(sql`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      executed_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  const checkResult = await database.execute(sql`
    SELECT name FROM _migrations WHERE name = 'hash_tokens_v1'
  `);

  if (checkResult.rows && checkResult.rows.length > 0) {
    console.log("Migration 'hash_tokens_v1' has already been applied. Exiting safely.");
    return;
  }

  console.log("Starting one-time token hash migration (hash_tokens_v1)...");
  console.log("This hashes all stored raw tokens so they are not stored in plain text.");
  console.log("Outstanding invite/reset links will continue to work after migration");
  console.log("because the lookup code also hashes the incoming token before querying.\n");

  await database.transaction(async (tx) => {
    const allTraders = await tx
      .select({ id: traders.id, inviteToken: traders.inviteToken })
      .from(traders)
      .where(isNotNull(traders.inviteToken));

    let traderCount = 0;
    for (const trader of allTraders) {
      if (!trader.inviteToken) continue;
      const hashed = hashToken(trader.inviteToken);
      await tx
        .update(traders)
        .set({ inviteToken: hashed })
        .where(eq(traders.id, trader.id));
      traderCount++;
    }
    console.log(`Traders: hashed ${traderCount} invite token(s).`);

    const allStaff = await tx
      .select({ id: staffMembers.id, inviteToken: staffMembers.inviteToken })
      .from(staffMembers)
      .where(isNotNull(staffMembers.inviteToken));

    let staffCount = 0;
    for (const staff of allStaff) {
      if (!staff.inviteToken) continue;
      const hashed = hashToken(staff.inviteToken);
      await tx
        .update(staffMembers)
        .set({ inviteToken: hashed })
        .where(eq(staffMembers.id, staff.id));
      staffCount++;
    }
    console.log(`Staff: hashed ${staffCount} invite token(s).`);

    const allResetTokens = await tx
      .select({ id: passwordResetTokens.id, token: passwordResetTokens.token })
      .from(passwordResetTokens)
      .where(and(isNotNull(passwordResetTokens.token), ne(passwordResetTokens.token, "")));

    let resetCount = 0;
    for (const rt of allResetTokens) {
      if (!rt.token) continue;
      const hashed = hashToken(rt.token);
      await tx
        .update(passwordResetTokens)
        .set({ token: hashed })
        .where(eq(passwordResetTokens.id, rt.id));
      resetCount++;
    }
    console.log(`Password reset tokens: hashed ${resetCount} token(s).`);

    await tx.execute(sql`
      INSERT INTO _migrations (name) VALUES ('hash_tokens_v1')
    `);
  });

  console.log("\nMigration complete. Recorded in _migrations table to prevent re-runs.");
  console.log("Outstanding invite/reset links will still work (lookup hashes incoming token).");
}

migrateTokens()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
