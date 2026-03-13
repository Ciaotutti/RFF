import { sql, isNotNull, and, ne, eq } from "drizzle-orm";
import { traders, staffMembers, passwordResetTokens } from "../../shared/schema";
import { hashToken } from "../utils/tokenHash";

export async function runTokenHashMigration(database: any): Promise<void> {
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
    return;
  }

  console.log("[migration] Running hash_tokens_v1: hashing stored tokens...");

  await database.transaction(async (tx: any) => {
    const allTraders = await tx
      .select({ id: traders.id, inviteToken: traders.inviteToken })
      .from(traders)
      .where(isNotNull(traders.inviteToken));

    let traderCount = 0;
    for (const trader of allTraders) {
      if (!trader.inviteToken) continue;
      await tx
        .update(traders)
        .set({ inviteToken: hashToken(trader.inviteToken) })
        .where(eq(traders.id, trader.id));
      traderCount++;
    }

    const allStaff = await tx
      .select({ id: staffMembers.id, inviteToken: staffMembers.inviteToken })
      .from(staffMembers)
      .where(isNotNull(staffMembers.inviteToken));

    let staffCount = 0;
    for (const staff of allStaff) {
      if (!staff.inviteToken) continue;
      await tx
        .update(staffMembers)
        .set({ inviteToken: hashToken(staff.inviteToken) })
        .where(eq(staffMembers.id, staff.id));
      staffCount++;
    }

    const allResetTokens = await tx
      .select({ id: passwordResetTokens.id, token: passwordResetTokens.token })
      .from(passwordResetTokens)
      .where(and(isNotNull(passwordResetTokens.token), ne(passwordResetTokens.token, "")));

    let resetCount = 0;
    for (const rt of allResetTokens) {
      if (!rt.token) continue;
      await tx
        .update(passwordResetTokens)
        .set({ token: hashToken(rt.token) })
        .where(eq(passwordResetTokens.id, rt.id));
      resetCount++;
    }

    await tx.execute(sql`
      INSERT INTO _migrations (name) VALUES ('hash_tokens_v1')
    `);

    console.log(`[migration] hash_tokens_v1 complete: ${traderCount} trader(s), ${staffCount} staff, ${resetCount} reset token(s).`);
  });
}
