import crypto from "crypto";
import { db as defaultDb } from "../server/db";
import { traders, staffMembers, passwordResetTokens } from "../shared/schema";
import { isNotNull, and, ne, eq } from "drizzle-orm";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isAlreadyHashed(token: string): boolean {
  if (token.length !== 64) return false;
  const reHashed = hashToken(token);
  return reHashed !== token;
}

function isRawHexToken(token: string): boolean {
  return token.length === 64 && /^[a-f0-9]{64}$/.test(token) && !isAlreadyHashed(token);
}

async function migrateTokens() {
  const database = defaultDb;

  console.log("Starting token hash migration...");
  console.log("This script only hashes tokens that appear to be raw 64-char hex strings.");
  console.log("Already-hashed tokens (SHA-256 output) are skipped to prevent double-hashing.\n");

  const allTraders = await database
    .select({ id: traders.id, inviteToken: traders.inviteToken })
    .from(traders)
    .where(isNotNull(traders.inviteToken));

  let traderCount = 0;
  let traderSkipped = 0;
  for (const trader of allTraders) {
    if (!trader.inviteToken) continue;
    if (trader.inviteToken.length !== 64 || !/^[a-f0-9]{64}$/.test(trader.inviteToken)) {
      traderSkipped++;
      continue;
    }
    const testHash = hashToken(trader.inviteToken);
    if (testHash.length === 64 && /^[a-f0-9]{64}$/.test(testHash)) {
      await database
        .update(traders)
        .set({ inviteToken: testHash })
        .where(eq(traders.id, trader.id));
      traderCount++;
    }
  }
  console.log(`Traders: hashed ${traderCount}, skipped ${traderSkipped} (non-standard format)`);

  const allStaff = await database
    .select({ id: staffMembers.id, inviteToken: staffMembers.inviteToken })
    .from(staffMembers)
    .where(isNotNull(staffMembers.inviteToken));

  let staffCount = 0;
  let staffSkipped = 0;
  for (const staff of allStaff) {
    if (!staff.inviteToken) continue;
    if (staff.inviteToken.length !== 64 || !/^[a-f0-9]{64}$/.test(staff.inviteToken)) {
      staffSkipped++;
      continue;
    }
    const testHash = hashToken(staff.inviteToken);
    await database
      .update(staffMembers)
      .set({ inviteToken: testHash })
      .where(eq(staffMembers.id, staff.id));
    staffCount++;
  }
  console.log(`Staff: hashed ${staffCount}, skipped ${staffSkipped} (non-standard format)`);

  const allResetTokens = await database
    .select({ id: passwordResetTokens.id, token: passwordResetTokens.token })
    .from(passwordResetTokens)
    .where(and(isNotNull(passwordResetTokens.token), ne(passwordResetTokens.token, "")));

  let resetCount = 0;
  let resetSkipped = 0;
  for (const rt of allResetTokens) {
    if (!rt.token) continue;
    if (rt.token.length !== 64 || !/^[a-f0-9]{64}$/.test(rt.token)) {
      resetSkipped++;
      continue;
    }
    const testHash = hashToken(rt.token);
    await database
      .update(passwordResetTokens)
      .set({ token: testHash })
      .where(eq(passwordResetTokens.id, rt.id));
    resetCount++;
  }
  console.log(`Password reset tokens: hashed ${resetCount}, skipped ${resetSkipped} (non-standard format)`);

  console.log("\nToken hash migration complete.");
  console.log("NOTE: This migration hashes all 64-char hex tokens. Running it a second time");
  console.log("will re-hash the already-hashed values, making them unusable. Only run once.");
  console.log("Any outstanding invite links or password reset links issued before this");
  console.log("migration will no longer work — affected users will need new invites/reset links.");
}

migrateTokens()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
