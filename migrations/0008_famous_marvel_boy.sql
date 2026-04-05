CREATE TABLE "security_audit_logs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" text NOT NULL,
	"user_id" text,
	"user_role" text,
	"ip_address" text,
	"details" text,
	"resource_type" text,
	"resource_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shift_sign_ins" ADD COLUMN "sign_in_date" text DEFAULT CURRENT_DATE NOT NULL;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD COLUMN "photo_url" text;--> statement-breakpoint
CREATE INDEX "security_audit_logs_event_type_idx" ON "security_audit_logs" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "security_audit_logs_created_at_idx" ON "security_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "security_audit_logs_user_id_idx" ON "security_audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "compliance_documents_status_idx" ON "compliance_documents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "compliance_documents_expiry_date_idx" ON "compliance_documents" USING btree ("expiry_date");--> statement-breakpoint
CREATE INDEX "compliance_documents_trader_type_idx" ON "compliance_documents" USING btree ("trader_id","document_type");--> statement-breakpoint
CREATE INDEX "conversation_messages_thread_created_idx" ON "conversation_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "daily_summaries_summary_date_idx" ON "daily_summaries" USING btree ("summary_date");--> statement-breakpoint
CREATE INDEX "hs_checklist_template_category_id_idx" ON "hs_checklist_template" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "organiser_notifications_trader_id_idx" ON "organiser_notifications" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "scorecard_feedback_trader_market_idx" ON "scorecard_feedback" USING btree ("trader_id","market_id");--> statement-breakpoint
CREATE INDEX "site_checks_template_category_id_idx" ON "site_checks_template" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "trader_check_issues_flagged_date_idx" ON "trader_check_issues" USING btree ("flagged_date");--> statement-breakpoint
CREATE INDEX "invitations_trader_status_idx" ON "trader_market_invitations" USING btree ("trader_id","status");--> statement-breakpoint
CREATE INDEX "traders_business_name_idx" ON "traders" USING btree ("business_name");