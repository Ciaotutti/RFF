import { pool } from "../db";
import { encryptWifiPassword } from "../utils/wifiEncryption";

const ENCRYPTION_PREFIX = "enc:v1:";

export async function migrateWifiPasswordsToEncrypted(): Promise<void> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, wifi_password FROM markets WHERE wifi_password IS NOT NULL AND wifi_password != ''`
    );

    let encrypted = 0;
    for (const row of result.rows) {
      if (row.wifi_password.startsWith(ENCRYPTION_PREFIX)) {
        continue;
      }
      const encryptedPassword = encryptWifiPassword(row.wifi_password);
      await client.query(
        `UPDATE markets SET wifi_password = $1 WHERE id = $2`,
        [encryptedPassword, row.id]
      );
      encrypted++;
    }

    if (encrypted > 0) {
      console.log(`[migration] Encrypted ${encrypted} WiFi password(s)`);
    }
  } finally {
    client.release();
  }
}
