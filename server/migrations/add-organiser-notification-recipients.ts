import type pg from "pg";

export async function ensureOrganiserNotificationRecipientsTable(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS organiser_notification_recipients (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        notification_id VARCHAR NOT NULL REFERENCES organiser_notifications(id) ON DELETE CASCADE,
        staff_member_id VARCHAR NOT NULL REFERENCES staff_members(id) ON DELETE CASCADE,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        read_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS organiser_notif_recipients_notif_staff_uidx
        ON organiser_notification_recipients(notification_id, staff_member_id);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS organiser_notif_recipients_staff_unread_idx
        ON organiser_notification_recipients(staff_member_id, is_read);
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS organiser_notifications_created_at_idx
        ON organiser_notifications(created_at);
    `);
  } finally {
    client.release();
  }
}
