import crypto from "crypto";
import { db as defaultDb } from "../server/db";
import { traders, staffMembers, passwordResetTokens } from "../shared/schema";
import { isNotNull, and, ne, eq, sql } from "drizzle-orm";
import fs from "fs";
import path from "path";

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const MIGRATION_FLAG_PATH = path.join(process.cwd(), ".token-migration-complete");

async function migrateTokens() {
  if (fs.existsSync(MIGRATION_FLAG_PATH)) {
    console.log("Migration has already been run (flag file exists). Exiting safely.");
    console.log("To force re-run, delete the file:", MIGRATION_FLAG_PATH);
    return;
  }

  const database = defaultDb;

  console.log("Starting one-time token hash migration...");
  console.log("This hashes all stored raw tokens so they are not stored in plain text.");
  console.log("Outstanding invite/reset links will continue to work after migration");
  console.log("because the lookup code also hashes the incoming token before querying.\n");

  const allTraders = await database
    .select({ id: traders.id, inviteToken: traders.inviteToken })
    .from(traders)
    .where(isNotNull(traders.inviteToken));

  let traderCount = 0;
  for (const trader of allTraders) {
    if (!trader.inviteToken) continue;
    const hashed = hashToken(trader.inviteToken);
    await database
      .update(traders)
      .set({ inviteToken: hashed })
      .where(eq(traders.id, trader.id));
    traderCount++;
  }
  console.log(`Traders: hashed ${traderCount} invite token(s).`);

  const allStaff = await database
    .select({ id: staffMembers.id, inviteToken: staffMembers.inviteToken })
    .from(staffMembers)
    .where(isNotNull(staffMembers.inviteToken));

  let staffCount = 0;
  for (const staff of allStaff) {
    if (!staff.inviteToken) continue;
    const hashed = hashToken(staff.inviteToken);
    await database
      .update(staffMembers)
      .set({ inviteToken: hashed })
      .where(eq(staffMembers.id, staff.id));
    staffCount++;
  }
  console.log(`Staff: hashed ${staffCount} invite token(s).`);

  const allResetTokens = await database
    .select({ id: passwordResetTokens.id, token: passwordResetTokens.token })
    .from(passwordResetTokens)
    .where(and(isNotNull(passwordResetTokens.token), ne(passwordResetTokens.token, "")));

  let resetCount = 0;
  for (const rt of allResetTokens) {
    if (!rt.token) continue;
    const hashed = hashToken(rt.token);
    await database
      .update(passwordResetTokens)
      .set({ token: hashed })
      .where(eq(passwordResetTokens.id, rt.id));
    resetCount++;
  }
  console.log(`Password reset tokens: hashed ${resetCount} token(s).`);

  fs.writeFileSync(MIGRATION_FLAG_PATH, new Date().toISOString());
  console.log("\nMigration complete. Flag file written to prevent re-runs.");
  console.log("Existing outstanding invite and reset links will still work.");
}

migrateTokens()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
  });
