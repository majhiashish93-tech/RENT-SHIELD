-- ====================================================================
-- RentShield Phase 7: Private Rental Documents, In-App Notifications
-- and Automated Payment Reminders
-- Migration: 20261228_phase7_documents_notifications_reminders.sql
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. USER TIMEZONE SUPPORT (for accurate reminder due-date checks)
-- --------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata';

-- --------------------------------------------------------------------
-- 2. RENTAL DOCUMENTS UPGRADE (Metadata, Archival & Property Link)
-- --------------------------------------------------------------------
ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS original_filename TEXT;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS mime_type TEXT;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE public.rental_documents
  ADD COLUMN IF NOT EXISTS archived_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_documents_property ON public.rental_documents(property_id);
CREATE INDEX IF NOT EXISTS idx_documents_archived ON public.rental_documents(tenancy_id, is_archived);

-- Backfill property_id on existing documents from their tenancy
UPDATE public.rental_documents rd
SET property_id = t.property_id
FROM public.tenancies t
WHERE rd.tenancy_id = t.id AND rd.property_id IS NULL;

-- Ensure RLS is enabled on rental_documents
ALTER TABLE public.rental_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenancy parties view documents" ON public.rental_documents;
CREATE POLICY "Tenancy parties view documents"
  ON public.rental_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rental_documents.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert documents" ON public.rental_documents;
CREATE POLICY "Tenancy parties insert documents"
  ON public.rental_documents FOR INSERT
  WITH CHECK (
    (uploaded_by IS NULL OR uploaded_by = auth.uid()) AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rental_documents.tenancy_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
      AND (
        public.rental_documents.property_id IS NULL
        OR public.rental_documents.property_id = t.property_id
      )
    )
  );

DROP POLICY IF EXISTS "Tenancy parties update documents" ON public.rental_documents;
CREATE POLICY "Tenancy parties update documents"
  ON public.rental_documents FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rental_documents.tenancy_id
      AND (
        t.landlord_id = auth.uid()
        OR (t.tenant_id = auth.uid() AND public.rental_documents.uploaded_by = auth.uid())
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rental_documents.tenancy_id
      AND (
        t.landlord_id = auth.uid()
        OR (t.tenant_id = auth.uid() AND public.rental_documents.uploaded_by = auth.uid())
      )
    )
  );

-- Restrict hard DELETE: historical rental records must be archived instead of erased.
-- Only the uploader or landlord may delete non-historical 'other' drafts.
DROP POLICY IF EXISTS "Restrict delete of historical documents" ON public.rental_documents;
CREATE POLICY "Restrict delete of historical documents"
  ON public.rental_documents FOR DELETE
  USING (
    document_type = 'other' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.rental_documents.tenancy_id
      AND (
        t.landlord_id = auth.uid()
        OR (t.tenant_id = auth.uid() AND public.rental_documents.uploaded_by = auth.uid())
      )
    )
  );

-- --------------------------------------------------------------------
-- 3. PRIVATE SUPABASE STORAGE BUCKET: rental-documents
-- --------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'rental-documents',
  'rental-documents',
  false,
  10485760, -- 10MB max
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760;

-- Storage RLS policies strictly scoped to tenancy folder: <tenancy_id>/<filename>
DROP POLICY IF EXISTS "Tenancy parties read rental documents" ON storage.objects;
CREATE POLICY "Tenancy parties read rental documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'rental-documents' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties upload rental documents" ON storage.objects;
CREATE POLICY "Tenancy parties upload rental documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'rental-documents' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authorized parties delete non-historical rental documents" ON storage.objects;
CREATE POLICY "Authorized parties delete non-historical rental documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'rental-documents' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.landlord_id = auth.uid() OR owner = auth.uid())
    )
  );

-- --------------------------------------------------------------------
-- 4. IN-APP NOTIFICATIONS UPGRADE & HARDENED RLS
-- --------------------------------------------------------------------
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_notification_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_notification_type_check
  CHECK (notification_type IN (
    'rent_due',
    'rent_overdue',
    'utility_due',
    'utility_overdue',
    'payment_received',
    'maintenance_update',
    'document_uploaded',
    'tenancy_update',
    'general'
  ));

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS tenancy_id UUID REFERENCES public.tenancies(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS link_tab TEXT;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS entity_type TEXT;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS entity_id TEXT;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS dedupe_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedupe_key
  ON public.notifications(user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, read_status, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Fix overly permissive legacy INSERT policy: users may only notify themselves
-- or a verified counterparty in a shared tenancy. System reminders use SECURITY DEFINER / service_role.
DROP POLICY IF EXISTS "System/Users insert notifications" ON public.notifications;
CREATE POLICY "Authorized parties insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND (
      user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.tenancies t
        WHERE (t.tenant_id = auth.uid() AND t.landlord_id = public.notifications.user_id)
           OR (t.landlord_id = auth.uid() AND t.tenant_id = public.notifications.user_id)
      )
    )
  );

-- --------------------------------------------------------------------
-- 5. AUTOMATED PAYMENT REMINDER LOGS (Deduplication & Retry Audit)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenancy_id UUID NOT NULL REFERENCES public.tenancies(id) ON DELETE CASCADE,
  recipient_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('rent_payment', 'utility_bill')),
  entity_id UUID NOT NULL,
  reminder_kind TEXT NOT NULL CHECK (reminder_kind IN ('upcoming_3d', 'upcoming_1d', 'due_today', 'overdue_1d', 'overdue_3d', 'overdue_7d', 'overdue_weekly')),
  reminder_date DATE NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'sms')),
  dedupe_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'skipped_paid')),
  attempts INT NOT NULL DEFAULT 1,
  error_message TEXT,
  user_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  notification_id UUID REFERENCES public.notifications(id) ON DELETE SET NULL,
  outstanding_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_reminder_logs_tenancy ON public.payment_reminder_logs(tenancy_id, reminder_date DESC);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_recipient ON public.payment_reminder_logs(recipient_user_id, created_at DESC);

ALTER TABLE public.payment_reminder_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenancy parties view own reminder logs" ON public.payment_reminder_logs;
CREATE POLICY "Tenancy parties view own reminder logs"
  ON public.payment_reminder_logs FOR SELECT
  USING (
    recipient_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = public.payment_reminder_logs.tenancy_id
      AND t.landlord_id = auth.uid()
    )
  );

-- --------------------------------------------------------------------
-- 6. RPC: SECURE ARCHIVE / RESTORE DOCUMENT (Preserves Historical Records)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_rental_document_archived(
  p_document_id UUID,
  p_archived BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_doc RECORD;
  v_tenancy RECORD;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_doc FROM public.rental_documents WHERE id = p_document_id;
  IF v_doc IS NULL THEN
    RAISE EXCEPTION 'Document not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_doc.tenancy_id;
  IF v_tenancy IS NULL THEN
    RAISE EXCEPTION 'Associated tenancy not found';
  END IF;

  IF v_caller != v_tenancy.landlord_id AND v_caller != v_doc.uploaded_by THEN
    RAISE EXCEPTION 'Unauthorized: Only the landlord or document uploader can archive this record';
  END IF;

  UPDATE public.rental_documents
  SET
    is_archived = p_archived,
    archived_at = CASE WHEN p_archived THEN now() ELSE NULL END,
    archived_by = CASE WHEN p_archived THEN v_caller ELSE NULL END
  WHERE id = p_document_id;

  INSERT INTO public.activity_logs (user_id, tenancy_id, action, details)
  VALUES (
    v_caller,
    v_doc.tenancy_id,
    CASE WHEN p_archived THEN 'Document Archived' ELSE 'Document Restored' END,
    jsonb_build_object(
      'document_id', p_document_id,
      'document_type', v_doc.document_type
    )
  );

  RETURN jsonb_build_object('success', true, 'is_archived', p_archived);
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_rental_document_archived(UUID, BOOLEAN) TO authenticated;

-- --------------------------------------------------------------------
-- 7. RPC: MARK ALL NOTIFICATIONS AS READ
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_count INT;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.notifications
  SET
    read_status = true,
    read_at = COALESCE(read_at, now())
  WHERE user_id = v_caller AND read_status = false;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('success', true, 'updated_count', v_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read() TO authenticated;

-- --------------------------------------------------------------------
-- 8. RPC: GENERATE DUE & OVERDUE PAYMENT REMINDERS (Timezone-Aware, Deduplicated)
-- Can be called by pg_cron (service_role) or by an authenticated landlord/tenant
-- scoped strictly to their own tenancies.
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_due_reminders(
  p_tenancy_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_is_service BOOLEAN;
  v_rec RECORD;
  v_tz TEXT;
  v_local_today DATE;
  v_days_diff INT;
  v_balance NUMERIC(10, 2);
  v_kind TEXT;
  v_dedupe_key TEXT;
  v_notif_id UUID;
  v_notif_type TEXT;
  v_title TEXT;
  v_msg TEXT;
  v_created INT := 0;
  v_skipped_paid INT := 0;
  v_skipped_dup INT := 0;
  v_failed INT := 0;
BEGIN
  v_caller := auth.uid();
  v_is_service := (current_setting('role', true) = 'service_role') OR (v_caller IS NULL);

  IF NOT v_is_service AND p_tenancy_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id = p_tenancy_id
      AND (t.tenant_id = v_caller OR t.landlord_id = v_caller)
    ) THEN
      RAISE EXCEPTION 'Unauthorized: Caller is not a party to this tenancy';
    END IF;
  END IF;

  -- A. RENT OBLIGATIONS
  FOR v_rec IN
    SELECT
      rp.id,
      rp.tenancy_id,
      rp.billing_period,
      rp.amount_due,
      rp.amount_paid,
      rp.due_date,
      rp.status,
      t.tenant_id,
      t.landlord_id,
      COALESCE(p.name, 'Your rental property') AS property_name,
      COALESCE(pr.timezone, 'Asia/Kolkata') AS user_tz
    FROM public.rent_payments rp
    JOIN public.tenancies t ON t.id = rp.tenancy_id
    JOIN public.properties p ON p.id = t.property_id
    LEFT JOIN public.profiles pr ON pr.id = t.tenant_id
    WHERE t.status = 'active'
      AND (p_tenancy_id IS NULL OR rp.tenancy_id = p_tenancy_id)
      AND (v_is_service OR t.tenant_id = v_caller OR t.landlord_id = v_caller)
  LOOP
    BEGIN
      v_balance := GREATEST(0, COALESCE(v_rec.amount_due, 0) - COALESCE(v_rec.amount_paid, 0));
      IF v_balance <= 0 OR v_rec.status = 'paid' THEN
        v_skipped_paid := v_skipped_paid + 1;
        CONTINUE;
      END IF;

      v_tz := COALESCE(NULLIF(v_rec.user_tz, ''), 'Asia/Kolkata');
      v_local_today := (now() AT TIME ZONE v_tz)::date;
      v_days_diff := v_rec.due_date - v_local_today;

      v_kind := CASE
        WHEN v_days_diff = 3 THEN 'upcoming_3d'
        WHEN v_days_diff = 1 THEN 'upcoming_1d'
        WHEN v_days_diff = 0 THEN 'due_today'
        WHEN v_days_diff = -1 THEN 'overdue_1d'
        WHEN v_days_diff = -3 THEN 'overdue_3d'
        WHEN v_days_diff = -7 THEN 'overdue_7d'
        WHEN v_days_diff < -7 AND ((-v_days_diff) % 7 = 0) THEN 'overdue_weekly'
        ELSE NULL
      END;

      IF v_kind IS NULL THEN
        CONTINUE;
      END IF;

      v_dedupe_key := 'rent_payment:' || v_rec.id::text || ':' || v_kind || ':' || v_local_today::text;

      IF EXISTS (SELECT 1 FROM public.payment_reminder_logs WHERE dedupe_key = v_dedupe_key AND status = 'sent') THEN
        v_skipped_dup := v_skipped_dup + 1;
        CONTINUE;
      END IF;

      IF v_days_diff >= 0 THEN
        v_notif_type := 'rent_due';
        v_title := CASE
          WHEN v_days_diff = 0 THEN 'Rent Due Today'
          ELSE 'Upcoming Rent Due in ' || v_days_diff || ' Day' || CASE WHEN v_days_diff = 1 THEN '' ELSE 's' END
        END;
        v_msg := 'Rent of ₹' || round(v_balance, 0)::text || ' for ' || v_rec.billing_period || ' (' || v_rec.property_name || ') is due on ' || to_char(v_rec.due_date, 'DD Mon YYYY') || '.';
      ELSE
        v_notif_type := 'rent_overdue';
        v_title := 'Overdue Rent Reminder';
        v_msg := 'Outstanding rent balance of ₹' || round(v_balance, 0)::text || ' for ' || v_rec.billing_period || ' (' || v_rec.property_name || ') is overdue by ' || (-v_days_diff) || ' day(s).';
      END IF;

      INSERT INTO public.notifications (
        user_id, tenancy_id, title, message, notification_type, link_tab, entity_type, entity_id, dedupe_key
      ) VALUES (
        v_rec.tenant_id, v_rec.tenancy_id, v_title, v_msg, v_notif_type, 'ledger', 'rent_payment', v_rec.id::text, v_dedupe_key
      )
      ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
      RETURNING id INTO v_notif_id;

      IF v_notif_id IS NULL THEN
        v_skipped_dup := v_skipped_dup + 1;
        CONTINUE;
      END IF;

      INSERT INTO public.payment_reminder_logs (
        tenancy_id, recipient_user_id, entity_type, entity_id, reminder_kind, reminder_date,
        channel, dedupe_key, status, user_timezone, notification_id, outstanding_amount
      ) VALUES (
        v_rec.tenancy_id, v_rec.tenant_id, 'rent_payment', v_rec.id, v_kind, v_local_today,
        'in_app', v_dedupe_key, 'sent', v_tz, v_notif_id, v_balance
      )
      ON CONFLICT (dedupe_key) DO UPDATE SET
        status = 'sent',
        attempts = public.payment_reminder_logs.attempts + 1,
        notification_id = EXCLUDED.notification_id,
        error_message = NULL,
        updated_at = now();

      v_created := v_created + 1;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      INSERT INTO public.payment_reminder_logs (
        tenancy_id, recipient_user_id, entity_type, entity_id, reminder_kind, reminder_date,
        channel, dedupe_key, status, error_message, user_timezone, outstanding_amount
      ) VALUES (
        v_rec.tenancy_id, v_rec.tenant_id, 'rent_payment', v_rec.id, COALESCE(v_kind, 'due_today'), COALESCE(v_local_today, CURRENT_DATE),
        'in_app', COALESCE(v_dedupe_key, 'rent_err:' || v_rec.id::text || ':' || CURRENT_DATE::text), 'failed', SQLERRM, COALESCE(v_tz, 'Asia/Kolkata'), COALESCE(v_balance, 0)
      )
      ON CONFLICT (dedupe_key) DO UPDATE SET
        status = 'failed',
        attempts = public.payment_reminder_logs.attempts + 1,
        error_message = SQLERRM,
        updated_at = now();
    END;
  END LOOP;

  -- B. UTILITY BILLS
  FOR v_rec IN
    SELECT
      ub.id,
      ub.tenancy_id,
      ub.utility_type,
      ub.billing_period,
      ub.amount,
      ub.amount_paid,
      ub.due_date,
      ub.status,
      t.tenant_id,
      t.landlord_id,
      COALESCE(p.name, 'Your rental property') AS property_name,
      COALESCE(pr.timezone, 'Asia/Kolkata') AS user_tz
    FROM public.utility_bills ub
    JOIN public.tenancies t ON t.id = ub.tenancy_id
    JOIN public.properties p ON p.id = t.property_id
    LEFT JOIN public.profiles pr ON pr.id = t.tenant_id
    WHERE t.status = 'active'
      AND (p_tenancy_id IS NULL OR ub.tenancy_id = p_tenancy_id)
      AND (v_is_service OR t.tenant_id = v_caller OR t.landlord_id = v_caller)
  LOOP
    BEGIN
      v_balance := GREATEST(0, COALESCE(v_rec.amount, 0) - COALESCE(v_rec.amount_paid, 0));
      IF v_balance <= 0 OR v_rec.status = 'paid' THEN
        v_skipped_paid := v_skipped_paid + 1;
        CONTINUE;
      END IF;

      v_tz := COALESCE(NULLIF(v_rec.user_tz, ''), 'Asia/Kolkata');
      v_local_today := (now() AT TIME ZONE v_tz)::date;
      v_days_diff := v_rec.due_date - v_local_today;

      v_kind := CASE
        WHEN v_days_diff = 3 THEN 'upcoming_3d'
        WHEN v_days_diff = 1 THEN 'upcoming_1d'
        WHEN v_days_diff = 0 THEN 'due_today'
        WHEN v_days_diff = -1 THEN 'overdue_1d'
        WHEN v_days_diff = -3 THEN 'overdue_3d'
        WHEN v_days_diff = -7 THEN 'overdue_7d'
        WHEN v_days_diff < -7 AND ((-v_days_diff) % 7 = 0) THEN 'overdue_weekly'
        ELSE NULL
      END;

      IF v_kind IS NULL THEN
        CONTINUE;
      END IF;

      v_dedupe_key := 'utility_bill:' || v_rec.id::text || ':' || v_kind || ':' || v_local_today::text;

      IF EXISTS (SELECT 1 FROM public.payment_reminder_logs WHERE dedupe_key = v_dedupe_key AND status = 'sent') THEN
        v_skipped_dup := v_skipped_dup + 1;
        CONTINUE;
      END IF;

      IF v_days_diff >= 0 THEN
        v_notif_type := 'utility_due';
        v_title := CASE
          WHEN v_days_diff = 0 THEN initcap(v_rec.utility_type) || ' Bill Due Today'
          ELSE 'Upcoming ' || initcap(v_rec.utility_type) || ' Bill Due in ' || v_days_diff || ' Day' || CASE WHEN v_days_diff = 1 THEN '' ELSE 's' END
        END;
        v_msg := initcap(v_rec.utility_type) || ' bill balance of ₹' || round(v_balance, 0)::text || ' for ' || v_rec.billing_period || ' is due on ' || to_char(v_rec.due_date, 'DD Mon YYYY') || '.';
      ELSE
        v_notif_type := 'utility_overdue';
        v_title := 'Overdue ' || initcap(v_rec.utility_type) || ' Bill';
        v_msg := 'Outstanding ' || lower(v_rec.utility_type) || ' bill balance of ₹' || round(v_balance, 0)::text || ' for ' || v_rec.billing_period || ' is overdue by ' || (-v_days_diff) || ' day(s).';
      END IF;

      INSERT INTO public.notifications (
        user_id, tenancy_id, title, message, notification_type, link_tab, entity_type, entity_id, dedupe_key
      ) VALUES (
        v_rec.tenant_id, v_rec.tenancy_id, v_title, v_msg, v_notif_type, 'utility', 'utility_bill', v_rec.id::text, v_dedupe_key
      )
      ON CONFLICT (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
      RETURNING id INTO v_notif_id;

      IF v_notif_id IS NULL THEN
        v_skipped_dup := v_skipped_dup + 1;
        CONTINUE;
      END IF;

      INSERT INTO public.payment_reminder_logs (
        tenancy_id, recipient_user_id, entity_type, entity_id, reminder_kind, reminder_date,
        channel, dedupe_key, status, user_timezone, notification_id, outstanding_amount
      ) VALUES (
        v_rec.tenancy_id, v_rec.tenant_id, 'utility_bill', v_rec.id, v_kind, v_local_today,
        'in_app', v_dedupe_key, 'sent', v_tz, v_notif_id, v_balance
      )
      ON CONFLICT (dedupe_key) DO UPDATE SET
        status = 'sent',
        attempts = public.payment_reminder_logs.attempts + 1,
        notification_id = EXCLUDED.notification_id,
        error_message = NULL,
        updated_at = now();

      v_created := v_created + 1;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      INSERT INTO public.payment_reminder_logs (
        tenancy_id, recipient_user_id, entity_type, entity_id, reminder_kind, reminder_date,
        channel, dedupe_key, status, error_message, user_timezone, outstanding_amount
      ) VALUES (
        v_rec.tenancy_id, v_rec.tenant_id, 'utility_bill', v_rec.id, COALESCE(v_kind, 'due_today'), COALESCE(v_local_today, CURRENT_DATE),
        'in_app', COALESCE(v_dedupe_key, 'util_err:' || v_rec.id::text || ':' || CURRENT_DATE::text), 'failed', SQLERRM, COALESCE(v_tz, 'Asia/Kolkata'), COALESCE(v_balance, 0)
      )
      ON CONFLICT (dedupe_key) DO UPDATE SET
        status = 'failed',
        attempts = public.payment_reminder_logs.attempts + 1,
        error_message = SQLERRM,
        updated_at = now();
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'created', v_created,
    'skipped_paid', v_skipped_paid,
    'skipped_duplicate', v_skipped_dup,
    'failed', v_failed
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.generate_due_reminders(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_due_reminders(UUID) TO service_role;

-- --------------------------------------------------------------------
-- 9. REALTIME ENABLEMENT FOR NOTIFICATIONS
-- --------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
