import type pg from "pg";

export async function ensureDocumentReviewFields(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      ALTER TABLE compliance_documents
        ADD COLUMN IF NOT EXISTS uploaded_by_user_id text,
        ADD COLUMN IF NOT EXISTS uploaded_by_name text,
        ADD COLUMN IF NOT EXISTS reviewed_by_user_id text,
        ADD COLUMN IF NOT EXISTS reviewed_by_name text;
    `);
  } finally {
    client.release();
  }
}
