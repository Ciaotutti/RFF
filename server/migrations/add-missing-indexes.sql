CREATE INDEX IF NOT EXISTS "daily_summaries_market_id_idx" ON "daily_summaries" ("market_id");
CREATE INDEX IF NOT EXISTS "daily_summaries_summary_date_idx" ON "daily_summaries" ("summary_date");
CREATE INDEX IF NOT EXISTS "organiser_notifications_trader_id_idx" ON "organiser_notifications" ("trader_id");
CREATE INDEX IF NOT EXISTS "hs_checklist_template_category_id_idx" ON "hs_checklist_template" ("category_id");
CREATE INDEX IF NOT EXISTS "site_checks_template_category_id_idx" ON "site_checks_template" ("category_id");
CREATE INDEX IF NOT EXISTS "trader_check_issues_flagged_date_idx" ON "trader_check_issues" ("flagged_date");
