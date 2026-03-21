CREATE TABLE "activity_logs" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"action_type" text NOT NULL,
	"description" text NOT NULL,
	"actor_type" text DEFAULT 'organiser' NOT NULL,
	"actor_name" text,
	"target_type" text,
	"target_id" text,
	"target_name" text,
	"metadata" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "application_messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" varchar NOT NULL,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"subject" text NOT NULL,
	"content" text NOT NULL,
	"message_type" text DEFAULT 'general' NOT NULL,
	"sent_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calendar_events" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"visibility" text DEFAULT 'everyone' NOT NULL,
	"recurrence_type" text DEFAULT 'none' NOT NULL,
	"recurrence_end_date" text,
	"parent_event_id" varchar,
	"excluded_dates" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"created_by" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "compliance_documents" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"document_type" text NOT NULL,
	"file_name" text NOT NULL,
	"file_url" text NOT NULL,
	"expiry_date" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"review_notes" text,
	"uploaded_at" timestamp DEFAULT now() NOT NULL,
	"reviewed_at" timestamp,
	"ai_extraction_status" text DEFAULT 'pending',
	"ai_extraction_error" text,
	"confirmed_by_trader" boolean DEFAULT false,
	"confirmed_at" timestamp,
	"coverage_amount" text,
	"insurer_name" text,
	"policy_number" text,
	"insured_party_name" text,
	"certificate_number" text,
	"issuing_authority" text,
	"hygiene_rating" text,
	"engineer_name" text,
	"issue_date" text,
	"extracted_business_name" text,
	"alert_30_day_sent" boolean DEFAULT false,
	"alert_7_day_sent" boolean DEFAULT false,
	"alert_expired_sent" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "conversation_messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" varchar NOT NULL,
	"sender_type" text NOT NULL,
	"sender_name" text,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversation_threads" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"subject" text NOT NULL,
	"last_message_at" timestamp DEFAULT now() NOT NULL,
	"trader_unread_count" integer DEFAULT 0 NOT NULL,
	"organiser_unread_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_summaries" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"total_traders" integer DEFAULT 0 NOT NULL,
	"traders_checked_in" integer DEFAULT 0 NOT NULL,
	"traders_no_show" integer DEFAULT 0 NOT NULL,
	"opening_checklist_complete" boolean DEFAULT false NOT NULL,
	"closing_checklist_complete" boolean DEFAULT false NOT NULL,
	"opening_time" text,
	"closing_time" text,
	"incident_count" integer DEFAULT 0 NOT NULL,
	"photo_count" integer DEFAULT 0 NOT NULL,
	"diary_entry_count" integer DEFAULT 0 NOT NULL,
	"weather_conditions" text,
	"temperature" text,
	"highlights" text,
	"issues" text,
	"manager_notes" text,
	"submitted_by" text,
	"submitted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "market_broadcasts" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"message" text NOT NULL,
	"recipient_group" text DEFAULT 'all' NOT NULL,
	"recipient_count" integer DEFAULT 0 NOT NULL,
	"channel" text DEFAULT 'all' NOT NULL,
	"urgency" text DEFAULT 'normal' NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"sent_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "market_categories" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"location" text,
	"site_contacts" text,
	"locked" boolean DEFAULT false NOT NULL,
	"market_manual_url" text,
	"market_manual_file_name" text,
	"code_of_conduct_url" text,
	"code_of_conduct_file_name" text,
	"floorplan_url" text,
	"floorplan_file_name" text,
	"emergency_contacts" jsonb,
	"key_locations" jsonb,
	"quick_reference" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "market_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "market_checklists" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"type" text NOT NULL,
	"items" text DEFAULT '[]' NOT NULL,
	"completed_at" timestamp,
	"completed_by" text
);
--> statement-breakpoint
CREATE TABLE "market_documents" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"document_type" text NOT NULL,
	"file_name" text NOT NULL,
	"file_url" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "market_incidents" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"type" text NOT NULL,
	"severity" text DEFAULT 'low' NOT NULL,
	"description" text NOT NULL,
	"location" text,
	"actions_taken" text,
	"resolved" boolean DEFAULT false NOT NULL,
	"reported_at" timestamp DEFAULT now() NOT NULL,
	"resolved_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "market_photos" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"caption" text,
	"url" text NOT NULL,
	"taken_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "markets" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organiser_id" varchar NOT NULL,
	"category_id" varchar,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"date" text NOT NULL,
	"end_date" text,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"capacity" text DEFAULT '50' NOT NULL,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"cancellation_reason" text,
	"waste_facilities" text,
	"water_facilities" text,
	"loading_bays" text,
	"key_contact_details" text,
	"wifi_name" text,
	"wifi_password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_templates" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"subject" text NOT NULL,
	"content" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject" text NOT NULL,
	"content" text NOT NULL,
	"category" text DEFAULT 'general' NOT NULL,
	"recipient_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"scheduled_for" timestamp,
	"sent_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organiser_notifications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text DEFAULT 'message' NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"trader_id" varchar,
	"trader_name" text,
	"related_id" varchar,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_reset_tokens" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"token" text,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "password_reset_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar,
	"staff_member_id" varchar,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscriptions_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "scorecard_feedback" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"market_id" varchar,
	"submitted_by" text NOT NULL,
	"submitter_role" text DEFAULT 'market_manager' NOT NULL,
	"attitude_rating" integer,
	"presentation_rating" integer,
	"rules_rating" integer,
	"overall_quality_rating" integer,
	"produce_rating" integer,
	"comment" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scorecard_notes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"author_name" text NOT NULL,
	"note_type" text DEFAULT 'general' NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shift_sign_ins" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"person_name" text NOT NULL,
	"role" text NOT NULL,
	"sign_in_time" text NOT NULL,
	"sign_out_time" text,
	"signed_in_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_diary_entries" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"title" text,
	"category" text DEFAULT 'general' NOT NULL,
	"priority" text DEFAULT 'low' NOT NULL,
	"content" text NOT NULL,
	"author" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_inductions" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staff_id" varchar NOT NULL,
	"category_id" varchar NOT NULL,
	"status" text DEFAULT 'not_started' NOT NULL,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_members" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"address" text,
	"next_of_kin_name" text,
	"next_of_kin_phone" text,
	"next_of_kin_relation" text,
	"role" text DEFAULT 'market_manager' NOT NULL,
	"can_approve_documents" boolean DEFAULT false NOT NULL,
	"can_manage_waitlist" boolean DEFAULT false NOT NULL,
	"can_manage_markets" boolean DEFAULT false NOT NULL,
	"invite_token" text,
	"invite_status" text DEFAULT 'pending' NOT NULL,
	"profile_completed" boolean DEFAULT false NOT NULL,
	"auth0_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "staff_members_email_unique" UNIQUE("email"),
	CONSTRAINT "staff_members_invite_token_unique" UNIQUE("invite_token")
);
--> statement-breakpoint
CREATE TABLE "stalls" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" varchar NOT NULL,
	"number" text NOT NULL,
	"size" text DEFAULT 'medium' NOT NULL,
	"status" text DEFAULT 'available' NOT NULL,
	"amenities" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"position_x" integer DEFAULT 0 NOT NULL,
	"position_y" integer DEFAULT 0 NOT NULL,
	"width" integer DEFAULT 1 NOT NULL,
	"height" integer DEFAULT 1 NOT NULL,
	"trader_id" varchar,
	"trader_name" text,
	"category" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_applications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"selected_markets" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"trading_dates" text DEFAULT 'regular' NOT NULL,
	"company_name" text NOT NULL,
	"proposed_offer" text NOT NULL,
	"website" text NOT NULL,
	"social_media" text NOT NULL,
	"unique_description" text NOT NULL,
	"experience" text,
	"quality_standards" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"power_requirements" text DEFAULT '0-500w' NOT NULL,
	"gas_usage" text DEFAULT 'no' NOT NULL,
	"stall_preference" text DEFAULT 'stall' NOT NULL,
	"vehicle_dimensions" text,
	"contact_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"primary_tag" text,
	"sub_tags" text,
	"market_category_ids" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "trader_applications_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "trader_category_access" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"category_id" varchar NOT NULL,
	"granted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_check_ins" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"trader_id" varchar NOT NULL,
	"stall_number" text,
	"checked_in_at" timestamp,
	"status" text DEFAULT 'expected' NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "trader_check_issues" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"trader_id" varchar NOT NULL,
	"check_item_id" text NOT NULL,
	"category" text NOT NULL,
	"label" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"flagged_date" date NOT NULL,
	"flagged_notes" text,
	"resolved_date" date,
	"resolved_by" text,
	"resolution_notes" text,
	"escalation_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_checks" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"trader_id" varchar NOT NULL,
	"check_date" date NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"check_type" text DEFAULT 'full' NOT NULL,
	"check_items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"visual_check_notes" text,
	"submitted_at" timestamp,
	"submitted_by" text
);
--> statement-breakpoint
CREATE TABLE "trader_interest_requests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"market_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"trader_message" text,
	"organiser_response" text,
	"assigned_stall_number" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"responded_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "trader_market_invitations" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"market_id" varchar NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"stall_number" text,
	"invited_at" timestamp DEFAULT now() NOT NULL,
	"responded_at" timestamp,
	"products_to_sell" text,
	"arrival_time" text,
	"staff_count" integer,
	"assigned_staff_ids" text[],
	"special_requests" text,
	"details_submitted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "trader_messages" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"message_id" varchar NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"is_acknowledged" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"acknowledged_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_notes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"author_name" text NOT NULL,
	"author_role" text DEFAULT 'organiser' NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_notifications" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"type" text DEFAULT 'message' NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"related_id" varchar,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_staff" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"role" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "traders" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_name" text NOT NULL,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"contact_names" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"emails" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"phones" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"markets" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"description" text,
	"logo_url" text,
	"website_url" text,
	"instagram" text,
	"facebook" text,
	"food_specialization" text,
	"dietary_options" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"stall_size" text,
	"power_requirements" text,
	"water_required" boolean DEFAULT false,
	"gas_usage" boolean DEFAULT false,
	"vehicle_dimensions" text,
	"experience" text,
	"trading_dates" text,
	"quality_standards" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"notes" text,
	"primary_tag" text,
	"sub_tags" text,
	"auth0_user_id" text,
	"invite_token" text,
	"invite_status" text DEFAULT 'not_invited' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "traders_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
ALTER TABLE "application_messages" ADD CONSTRAINT "application_messages_application_id_trader_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."trader_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_created_by_staff_members_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "compliance_documents" ADD CONSTRAINT "compliance_documents_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_thread_id_conversation_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."conversation_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_threads" ADD CONSTRAINT "conversation_threads_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_summaries" ADD CONSTRAINT "daily_summaries_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_broadcasts" ADD CONSTRAINT "market_broadcasts_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_checklists" ADD CONSTRAINT "market_checklists_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_documents" ADD CONSTRAINT "market_documents_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_incidents" ADD CONSTRAINT "market_incidents_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_photos" ADD CONSTRAINT "market_photos_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "markets" ADD CONSTRAINT "markets_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organiser_notifications" ADD CONSTRAINT "organiser_notifications_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_staff_member_id_staff_members_id_fk" FOREIGN KEY ("staff_member_id") REFERENCES "public"."staff_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard_feedback" ADD CONSTRAINT "scorecard_feedback_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard_feedback" ADD CONSTRAINT "scorecard_feedback_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scorecard_notes" ADD CONSTRAINT "scorecard_notes_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shift_sign_ins" ADD CONSTRAINT "shift_sign_ins_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD CONSTRAINT "site_diary_entries_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_inductions" ADD CONSTRAINT "staff_inductions_staff_id_trader_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."trader_staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_inductions" ADD CONSTRAINT "staff_inductions_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stalls" ADD CONSTRAINT "stalls_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stalls" ADD CONSTRAINT "stalls_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_category_access" ADD CONSTRAINT "trader_category_access_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_category_access" ADD CONSTRAINT "trader_category_access_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_check_ins" ADD CONSTRAINT "trader_check_ins_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_check_ins" ADD CONSTRAINT "trader_check_ins_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_check_issues" ADD CONSTRAINT "trader_check_issues_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_check_issues" ADD CONSTRAINT "trader_check_issues_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_checks" ADD CONSTRAINT "trader_checks_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_checks" ADD CONSTRAINT "trader_checks_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_interest_requests" ADD CONSTRAINT "trader_interest_requests_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_interest_requests" ADD CONSTRAINT "trader_interest_requests_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_market_invitations" ADD CONSTRAINT "trader_market_invitations_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_market_invitations" ADD CONSTRAINT "trader_market_invitations_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_messages" ADD CONSTRAINT "trader_messages_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_messages" ADD CONSTRAINT "trader_messages_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_notes" ADD CONSTRAINT "trader_notes_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_notifications" ADD CONSTRAINT "trader_notifications_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trader_staff" ADD CONSTRAINT "trader_staff_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_logs_created_at_idx" ON "activity_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "application_messages_application_id_idx" ON "application_messages" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "calendar_events_start_date_idx" ON "calendar_events" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "calendar_events_visibility_idx" ON "calendar_events" USING btree ("visibility");--> statement-breakpoint
CREATE INDEX "calendar_events_parent_event_id_idx" ON "calendar_events" USING btree ("parent_event_id");--> statement-breakpoint
CREATE INDEX "compliance_documents_trader_id_idx" ON "compliance_documents" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "conversation_messages_thread_id_idx" ON "conversation_messages" USING btree ("thread_id");--> statement-breakpoint
CREATE INDEX "conversation_threads_trader_id_idx" ON "conversation_threads" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "daily_summaries_market_id_idx" ON "daily_summaries" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "market_broadcasts_market_id_idx" ON "market_broadcasts" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "market_checklists_market_id_idx" ON "market_checklists" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "market_documents_market_id_idx" ON "market_documents" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "market_incidents_market_id_idx" ON "market_incidents" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "market_photos_market_id_idx" ON "market_photos" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "markets_category_id_idx" ON "markets" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "markets_organiser_id_idx" ON "markets" USING btree ("organiser_id");--> statement-breakpoint
CREATE INDEX "markets_status_idx" ON "markets" USING btree ("status");--> statement-breakpoint
CREATE INDEX "organiser_notifications_is_read_idx" ON "organiser_notifications" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_token_idx" ON "password_reset_tokens" USING btree ("token");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_email_idx" ON "password_reset_tokens" USING btree ("email");--> statement-breakpoint
CREATE INDEX "push_subscriptions_trader_id_idx" ON "push_subscriptions" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "push_subscriptions_staff_member_id_idx" ON "push_subscriptions" USING btree ("staff_member_id");--> statement-breakpoint
CREATE INDEX "push_subscriptions_endpoint_idx" ON "push_subscriptions" USING btree ("endpoint");--> statement-breakpoint
CREATE INDEX "scorecard_feedback_trader_id_idx" ON "scorecard_feedback" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "scorecard_feedback_market_id_idx" ON "scorecard_feedback" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "scorecard_notes_trader_id_idx" ON "scorecard_notes" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "shift_sign_ins_market_id_idx" ON "shift_sign_ins" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "site_diary_entries_market_id_idx" ON "site_diary_entries" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "staff_inductions_staff_id_idx" ON "staff_inductions" USING btree ("staff_id");--> statement-breakpoint
CREATE INDEX "staff_inductions_category_id_idx" ON "staff_inductions" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "staff_members_email_idx" ON "staff_members" USING btree ("email");--> statement-breakpoint
CREATE INDEX "staff_members_auth0_user_id_idx" ON "staff_members" USING btree ("auth0_user_id");--> statement-breakpoint
CREATE INDEX "staff_members_invite_token_idx" ON "staff_members" USING btree ("invite_token");--> statement-breakpoint
CREATE INDEX "stalls_trader_id_idx" ON "stalls" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "stalls_category_id_idx" ON "stalls" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "trader_applications_status_idx" ON "trader_applications" USING btree ("status");--> statement-breakpoint
CREATE INDEX "trader_applications_email_idx" ON "trader_applications" USING btree ("email");--> statement-breakpoint
CREATE INDEX "category_access_trader_id_idx" ON "trader_category_access" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "category_access_category_id_idx" ON "trader_category_access" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "trader_check_ins_market_id_idx" ON "trader_check_ins" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "trader_check_ins_trader_id_idx" ON "trader_check_ins" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "trader_check_issues_market_id_idx" ON "trader_check_issues" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "trader_check_issues_trader_id_idx" ON "trader_check_issues" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "trader_check_issues_status_idx" ON "trader_check_issues" USING btree ("status");--> statement-breakpoint
CREATE INDEX "trader_checks_market_id_idx" ON "trader_checks" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "trader_checks_trader_id_idx" ON "trader_checks" USING btree ("trader_id");--> statement-breakpoint
CREATE UNIQUE INDEX "trader_checks_market_trader_date_idx" ON "trader_checks" USING btree ("market_id","trader_id","check_date");--> statement-breakpoint
CREATE INDEX "interest_requests_trader_id_idx" ON "trader_interest_requests" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "interest_requests_market_id_idx" ON "trader_interest_requests" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "interest_requests_status_idx" ON "trader_interest_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invitations_trader_id_idx" ON "trader_market_invitations" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "invitations_market_id_idx" ON "trader_market_invitations" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX "trader_messages_trader_id_idx" ON "trader_messages" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "trader_messages_message_id_idx" ON "trader_messages" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "trader_notes_trader_id_idx" ON "trader_notes" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "trader_notifications_trader_id_idx" ON "trader_notifications" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "trader_staff_trader_id_idx" ON "trader_staff" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX "traders_auth0_user_id_idx" ON "traders" USING btree ("auth0_user_id");--> statement-breakpoint
CREATE INDEX "traders_invite_token_idx" ON "traders" USING btree ("invite_token");--> statement-breakpoint
CREATE INDEX "traders_status_idx" ON "traders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "traders_email_idx" ON "traders" USING btree ("email");