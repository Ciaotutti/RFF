DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_user;
GRANT app_user TO CURRENT_USER;

ALTER TABLE traders ENABLE ROW LEVEL SECURITY;
ALTER TABLE traders FORCE ROW LEVEL SECURITY;

ALTER TABLE compliance_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_documents FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_staff FORCE ROW LEVEL SECURITY;

ALTER TABLE staff_inductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_inductions FORCE ROW LEVEL SECURITY;

ALTER TABLE conversation_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_threads FORCE ROW LEVEL SECURITY;

ALTER TABLE conversation_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_messages FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_notifications FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_category_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_category_access FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_market_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_market_invitations FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_interest_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_interest_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_messages FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_check_ins FORCE ROW LEVEL SECURITY;

ALTER TABLE trader_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_checks FORCE ROW LEVEL SECURITY;

ALTER TABLE scorecard_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE scorecard_feedback FORCE ROW LEVEL SECURITY;

ALTER TABLE scorecard_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE scorecard_notes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_traders ON traders;
CREATE POLICY staff_all_traders ON traders
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_row ON traders;
CREATE POLICY trader_own_row ON traders
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS anon_read_traders ON traders;
CREATE POLICY anon_read_traders ON traders
  FOR SELECT
  USING (
    coalesce(current_setting('app.current_user_role', true), '') = ''
  );

DROP POLICY IF EXISTS anon_update_traders ON traders;
CREATE POLICY anon_update_traders ON traders
  FOR UPDATE
  USING (
    coalesce(current_setting('app.current_user_role', true), '') = ''
    AND invite_status = 'pending'
  )
  WITH CHECK (
    coalesce(current_setting('app.current_user_role', true), '') = ''
  );

DROP POLICY IF EXISTS staff_all_compliance_documents ON compliance_documents;
CREATE POLICY staff_all_compliance_documents ON compliance_documents
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_compliance_documents ON compliance_documents;
CREATE POLICY trader_own_compliance_documents ON compliance_documents
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_staff ON trader_staff;
CREATE POLICY staff_all_trader_staff ON trader_staff
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_staff ON trader_staff;
CREATE POLICY trader_own_trader_staff ON trader_staff
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_staff_inductions ON staff_inductions;
CREATE POLICY staff_all_staff_inductions ON staff_inductions
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_staff_inductions ON staff_inductions;
CREATE POLICY trader_own_staff_inductions ON staff_inductions
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND staff_id IN (
      SELECT id FROM trader_staff
      WHERE trader_id = current_setting('app.current_user_id', true)::text
    )
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND staff_id IN (
      SELECT id FROM trader_staff
      WHERE trader_id = current_setting('app.current_user_id', true)::text
    )
  );

DROP POLICY IF EXISTS staff_all_conversation_threads ON conversation_threads;
CREATE POLICY staff_all_conversation_threads ON conversation_threads
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_conversation_threads ON conversation_threads;
CREATE POLICY trader_own_conversation_threads ON conversation_threads
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_conversation_messages ON conversation_messages;
CREATE POLICY staff_all_conversation_messages ON conversation_messages
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_conversation_messages ON conversation_messages;
CREATE POLICY trader_own_conversation_messages ON conversation_messages
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND thread_id IN (
      SELECT id FROM conversation_threads
      WHERE trader_id = current_setting('app.current_user_id', true)::text
    )
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND thread_id IN (
      SELECT id FROM conversation_threads
      WHERE trader_id = current_setting('app.current_user_id', true)::text
    )
  );

DROP POLICY IF EXISTS staff_all_trader_notifications ON trader_notifications;
CREATE POLICY staff_all_trader_notifications ON trader_notifications
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_notifications ON trader_notifications;
CREATE POLICY trader_own_trader_notifications ON trader_notifications
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_category_access ON trader_category_access;
CREATE POLICY staff_all_trader_category_access ON trader_category_access
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_category_access ON trader_category_access;
CREATE POLICY trader_own_trader_category_access ON trader_category_access
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_market_invitations ON trader_market_invitations;
CREATE POLICY staff_all_trader_market_invitations ON trader_market_invitations
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_market_invitations ON trader_market_invitations;
CREATE POLICY trader_own_trader_market_invitations ON trader_market_invitations
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_interest_requests ON trader_interest_requests;
CREATE POLICY staff_all_trader_interest_requests ON trader_interest_requests
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_interest_requests ON trader_interest_requests;
CREATE POLICY trader_own_trader_interest_requests ON trader_interest_requests
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_messages ON trader_messages;
CREATE POLICY staff_all_trader_messages ON trader_messages
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_messages ON trader_messages;
CREATE POLICY trader_own_trader_messages ON trader_messages
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_check_ins ON trader_check_ins;
CREATE POLICY staff_all_trader_check_ins ON trader_check_ins
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_check_ins ON trader_check_ins;
CREATE POLICY trader_own_trader_check_ins ON trader_check_ins
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_trader_checks ON trader_checks;
CREATE POLICY staff_all_trader_checks ON trader_checks
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_trader_checks ON trader_checks;
CREATE POLICY trader_own_trader_checks ON trader_checks
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_scorecard_feedback ON scorecard_feedback;
CREATE POLICY staff_all_scorecard_feedback ON scorecard_feedback
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_scorecard_feedback ON scorecard_feedback;
CREATE POLICY trader_own_scorecard_feedback ON scorecard_feedback
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

DROP POLICY IF EXISTS staff_all_scorecard_notes ON scorecard_notes;
CREATE POLICY staff_all_scorecard_notes ON scorecard_notes
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_scorecard_notes ON scorecard_notes;
CREATE POLICY trader_own_scorecard_notes ON scorecard_notes
  FOR ALL
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  )
  WITH CHECK (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

-- Markets: staff full access, traders read-only for markets they are accepted into
ALTER TABLE markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE markets FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_markets ON markets;
CREATE POLICY staff_all_markets ON markets
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_read_markets ON markets;
CREATE POLICY trader_read_markets ON markets
  FOR SELECT
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND (
      id IN (
        SELECT tmi.market_id FROM trader_market_invitations tmi
        WHERE tmi.trader_id = current_setting('app.current_user_id', true)::text
          AND tmi.status = 'accepted'
      )
      OR category_id IN (
        SELECT tca.category_id FROM trader_category_access tca
        WHERE tca.trader_id = current_setting('app.current_user_id', true)::text
      )
    )
  );

DROP POLICY IF EXISTS anon_read_markets ON markets;
CREATE POLICY anon_read_markets ON markets
  FOR SELECT
  USING (
    coalesce(current_setting('app.current_user_role', true), '') = ''
  );

-- Market categories: staff full access, traders read-only
ALTER TABLE market_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_categories FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_market_categories ON market_categories;
CREATE POLICY staff_all_market_categories ON market_categories
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_read_market_categories ON market_categories;
CREATE POLICY trader_read_market_categories ON market_categories
  FOR SELECT
  USING (current_setting('app.current_user_role', true) = 'trader');

-- Stalls: staff full access, traders can see stalls assigned to them
ALTER TABLE stalls ENABLE ROW LEVEL SECURITY;
ALTER TABLE stalls FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_stalls ON stalls;
CREATE POLICY staff_all_stalls ON stalls
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS trader_own_stalls ON stalls;
CREATE POLICY trader_own_stalls ON stalls
  FOR SELECT
  USING (
    current_setting('app.current_user_role', true) = 'trader'
    AND trader_id = current_setting('app.current_user_id', true)::text
  );

-- Trader applications: staff full access, no trader access (applications are pre-account)
ALTER TABLE trader_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE trader_applications FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_trader_applications ON trader_applications;
CREATE POLICY staff_all_trader_applications ON trader_applications
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

DROP POLICY IF EXISTS anon_insert_trader_applications ON trader_applications;
CREATE POLICY anon_insert_trader_applications ON trader_applications
  FOR INSERT
  WITH CHECK (
    coalesce(current_setting('app.current_user_role', true), '') = ''
  );

DROP POLICY IF EXISTS anon_read_trader_applications ON trader_applications;
CREATE POLICY anon_read_trader_applications ON trader_applications
  FOR SELECT
  USING (
    coalesce(current_setting('app.current_user_role', true), '') = ''
  );

-- Site diary entries: staff full access, no trader access (operational data)
ALTER TABLE site_diary_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_diary_entries FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_site_diary_entries ON site_diary_entries;
CREATE POLICY staff_all_site_diary_entries ON site_diary_entries
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

-- Market photos: staff full access, no trader access (operational data)
ALTER TABLE market_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_photos FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_market_photos ON market_photos;
CREATE POLICY staff_all_market_photos ON market_photos
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

-- Daily summaries: staff full access, no trader access (operational reports)
ALTER TABLE daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_summaries FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_all_daily_summaries ON daily_summaries;
CREATE POLICY staff_all_daily_summaries ON daily_summaries
  FOR ALL
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'))
  WITH CHECK (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager', 'service'));

-- Security audit logs: staff read-only, service full access, no trader access
ALTER TABLE security_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_audit_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS staff_read_security_audit_logs ON security_audit_logs;
CREATE POLICY staff_read_security_audit_logs ON security_audit_logs
  FOR SELECT
  USING (current_setting('app.current_user_role', true) IN ('organiser', 'market_manager'));

DROP POLICY IF EXISTS service_all_security_audit_logs ON security_audit_logs;
CREATE POLICY service_all_security_audit_logs ON security_audit_logs
  FOR ALL
  USING (current_setting('app.current_user_role', true) = 'service')
  WITH CHECK (current_setting('app.current_user_role', true) = 'service');
