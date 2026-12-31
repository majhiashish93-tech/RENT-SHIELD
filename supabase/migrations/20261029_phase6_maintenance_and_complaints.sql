-- ====================================================================
-- RentShield Phase 6: Complete Real Maintenance and Complaint Management
-- Migration: 20261029_phase6_maintenance_and_complaints.sql
-- ====================================================================

-- 1. Upgrade maintenance_tickets table with flexible categories and workflow statuses
ALTER TABLE public.maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_category_check;
ALTER TABLE public.maintenance_tickets ADD CONSTRAINT maintenance_tickets_category_check
  CHECK (category IN (
    'Plumbing', 'Electrical', 'Water', 'Cleaning', 'Structural Damage', 
    'Security', 'Appliance', 'HVAC', 'General', 'Other',
    'plumbing', 'electrical', 'water', 'cleaning', 'structural damage', 
    'security', 'appliance', 'hvac', 'general', 'other'
  ));

ALTER TABLE public.maintenance_tickets DROP CONSTRAINT IF EXISTS maintenance_tickets_status_check;
ALTER TABLE public.maintenance_tickets ADD CONSTRAINT maintenance_tickets_status_check
  CHECK (status IN ('Submitted', 'Reported', 'In Progress', 'Resolved', 'Reopened'));

-- Add Phase 6 columns to maintenance_tickets
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_path TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_name TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS attachment_url TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS resolution_notes TEXT;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS reopened_at TIMESTAMPTZ;
ALTER TABLE public.maintenance_tickets ADD COLUMN IF NOT EXISTS reopened_reason TEXT;

-- 2. Dedicated Maintenance Ticket Status History Table
CREATE TABLE IF NOT EXISTS public.maintenance_ticket_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.maintenance_tickets(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ticket_history_ticket ON public.maintenance_ticket_history(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_history_created ON public.maintenance_ticket_history(created_at);

ALTER TABLE public.maintenance_ticket_history ENABLE ROW LEVEL SECURITY;

-- 3. Dedicated Maintenance Ticket Messages Table (Conversation Trail)
CREATE TABLE IF NOT EXISTS public.maintenance_ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.maintenance_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('tenant', 'landlord', 'admin')),
  message TEXT NOT NULL,
  attachment_path TEXT,
  attachment_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON public.maintenance_ticket_messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_messages_created ON public.maintenance_ticket_messages(created_at);

ALTER TABLE public.maintenance_ticket_messages ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- ROW LEVEL SECURITY POLICIES
-- ====================================================================

-- 4. RLS on maintenance_tickets
DROP POLICY IF EXISTS "Tenancy parties view maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Tenancy parties view maintenance tickets"
  ON public.maintenance_tickets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenants insert maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Tenants insert maintenance tickets"
  ON public.maintenance_tickets FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties update maintenance tickets" ON public.maintenance_tickets;
CREATE POLICY "Landlords update maintenance tickets"
  ON public.maintenance_tickets FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND t.landlord_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenancies t 
      WHERE t.id = public.maintenance_tickets.tenancy_id 
      AND t.landlord_id = auth.uid()
    )
  );

-- 5. RLS on maintenance_ticket_history
DROP POLICY IF EXISTS "Tenancy parties view ticket history" ON public.maintenance_ticket_history;
CREATE POLICY "Tenancy parties view ticket history"
  ON public.maintenance_ticket_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_history.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Tenancy parties insert ticket history" ON public.maintenance_ticket_history;
CREATE POLICY "Tenancy parties insert ticket history"
  ON public.maintenance_ticket_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_history.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- 6. RLS on maintenance_ticket_messages
DROP POLICY IF EXISTS "Tenancy parties view ticket messages" ON public.maintenance_ticket_messages;
CREATE POLICY "Tenancy parties view ticket messages"
  ON public.maintenance_ticket_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_messages.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authenticated users insert ticket messages" ON public.maintenance_ticket_messages;
CREATE POLICY "Authenticated users insert ticket messages"
  ON public.maintenance_ticket_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.maintenance_tickets mt
      JOIN public.tenancies t ON t.id = mt.tenancy_id
      WHERE mt.id = public.maintenance_ticket_messages.ticket_id
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- ====================================================================
-- SUPABASE STORAGE BUCKET & POLICIES
-- ====================================================================

-- Create private bucket for complaint attachments if not exists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'complaint-attachments', 
  'complaint-attachments', 
  false, 
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies for complaint-attachments (scoped strictly to tenancy folder)
DROP POLICY IF EXISTS "Tenancy parties view complaint attachments" ON storage.objects;
CREATE POLICY "Tenancy parties view complaint attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'complaint-attachments' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Authenticated users upload complaint attachments" ON storage.objects;
CREATE POLICY "Authenticated users upload complaint attachments"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'complaint-attachments' AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users update own complaint attachments" ON storage.objects;
CREATE POLICY "Users update own complaint attachments"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'complaint-attachments' AND
    owner = auth.uid() AND
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.id::text = (storage.foldername(name))[1]
      AND (t.tenant_id = auth.uid() OR t.landlord_id = auth.uid())
    )
  );

-- ====================================================================
-- SECURE DATABASE FUNCTIONS (RPCs)
-- ====================================================================

-- Function 1: Create Maintenance Complaint (Atomic creation + history + notification)
CREATE OR REPLACE FUNCTION public.create_maintenance_complaint(
  p_tenancy_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_category TEXT,
  p_priority TEXT,
  p_attachment_path TEXT DEFAULT NULL,
  p_attachment_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_tenancy RECORD;
  v_ticket_id UUID;
  v_ticket_num TEXT;
  v_result JSONB;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Validate active tenancy membership
  SELECT * INTO v_tenancy
  FROM public.tenancies
  WHERE id = p_tenancy_id
    AND status = 'active'
    AND (tenant_id = v_caller OR landlord_id = v_caller)
  LIMIT 1;

  IF v_tenancy IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: You are not an active party to this tenancy';
  END IF;

  -- Validate required fields
  IF trim(COALESCE(p_title, '')) = '' THEN
    RAISE EXCEPTION 'Complaint title is required';
  END IF;
  IF trim(COALESCE(p_description, '')) = '' THEN
    RAISE EXCEPTION 'Complaint description is required';
  END IF;

  -- Prevent forged attachment paths pointing outside caller's tenancy folder
  IF p_attachment_path IS NOT NULL AND p_attachment_path != '' THEN
    IF split_part(p_attachment_path, '/', 1) != p_tenancy_id::text
       AND split_part(p_attachment_path, '/', 2) != p_tenancy_id::text THEN
      RAISE EXCEPTION 'Unauthorized: Attachment path does not belong to this tenancy';
    END IF;
  END IF;

  -- Generate unique complaint reference: CMP-YYYYMM-XXXX
  v_ticket_num := 'CMP-' || to_char(now(), 'YYYYMM') || '-' || lpad((floor(random() * 9000 + 1000))::text, 4, '0');

  -- Insert complaint ticket
  INSERT INTO public.maintenance_tickets (
    tenancy_id,
    ticket_number,
    title,
    description,
    category,
    priority,
    status,
    reported_date,
    estimated_resolution,
    photos_count,
    attachment_path,
    attachment_name,
    created_at,
    updated_at
  ) VALUES (
    p_tenancy_id,
    v_ticket_num,
    p_title,
    p_description,
    p_category,
    COALESCE(p_priority, 'Medium'),
    'Submitted',
    now(),
    'Under review by property management',
    CASE WHEN p_attachment_path IS NOT NULL THEN 1 ELSE 0 END,
    p_attachment_path,
    p_attachment_name,
    now(),
    now()
  ) RETURNING id INTO v_ticket_id;

  -- Log initial status history
  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    v_ticket_id,
    NULL,
    'Submitted',
    v_caller,
    'Maintenance complaint registered by tenant',
    now()
  );

  -- Notify landlord
  IF v_tenancy.landlord_id IS NOT NULL AND v_tenancy.landlord_id != v_caller THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_tenancy.landlord_id,
      'New Maintenance Complaint Filed',
      'Tenant filed complaint #' || v_ticket_num || ': ' || p_title || ' (' || p_category || ' - ' || p_priority || ' priority)',
      'maintenance_update',
      false,
      now()
    );
  END IF;

  -- Activity log
  INSERT INTO public.activity_logs (
    user_id,
    tenancy_id,
    action,
    details,
    created_at
  ) VALUES (
    v_caller,
    p_tenancy_id,
    'Maintenance Complaint Filed',
    jsonb_build_object(
      'ticket_id', v_ticket_id,
      'ticket_number', v_ticket_num,
      'title', p_title,
      'category', p_category,
      'priority', p_priority
    ),
    now()
  );

  SELECT jsonb_build_object(
    'success', true,
    'ticket_id', v_ticket_id,
    'ticket_number', v_ticket_num
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Function 2: Update Maintenance Ticket Status (Landlord / Authorized party)
CREATE OR REPLACE FUNCTION public.update_maintenance_ticket_status_v2(
  p_ticket_id UUID,
  p_new_status TEXT,
  p_resolution_notes TEXT DEFAULT NULL,
  p_priority TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
  v_prev_status TEXT;
  v_recipient UUID;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Maintenance ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL OR (v_tenancy.landlord_id != v_caller AND v_tenancy.tenant_id != v_caller) THEN
    RAISE EXCEPTION 'Unauthorized: You are not authorized to update this complaint';
  END IF;

  -- Enforce strict role permissions: only landlords can advance status or change priority
  IF v_caller != v_tenancy.landlord_id THEN
    RAISE EXCEPTION 'Unauthorized: Only the property landlord can change complaint status or priority';
  END IF;

  -- Enforce valid status values and required resolution notes
  IF p_new_status NOT IN ('Submitted', 'Reported', 'In Progress', 'Resolved', 'Reopened') THEN
    RAISE EXCEPTION 'Invalid complaint status: %', p_new_status;
  END IF;
  IF p_new_status = 'Resolved' AND trim(COALESCE(p_resolution_notes, '')) = '' THEN
    RAISE EXCEPTION 'Resolution notes are required when marking a complaint as Resolved';
  END IF;

  v_prev_status := v_ticket.status;

  -- Update ticket record
  UPDATE public.maintenance_tickets
  SET 
    status = p_new_status,
    priority = COALESCE(p_priority, priority),
    resolution_notes = COALESCE(p_resolution_notes, resolution_notes),
    resolved_at = CASE WHEN p_new_status = 'Resolved' THEN now() ELSE resolved_at END,
    estimated_resolution = CASE 
      WHEN p_new_status = 'Resolved' THEN COALESCE(p_resolution_notes, 'Maintenance work completed and verified.')
      WHEN p_new_status = 'In Progress' THEN COALESCE(p_resolution_notes, 'Technician dispatched and actively inspecting unit.')
      ELSE estimated_resolution
    END,
    updated_at = now()
  WHERE id = p_ticket_id;

  -- Add to history audit trail
  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    p_ticket_id,
    v_prev_status,
    p_new_status,
    v_caller,
    p_resolution_notes,
    now()
  );

  -- Determine notification recipient (the other party)
  IF v_caller = v_tenancy.landlord_id THEN
    v_recipient := v_tenancy.tenant_id;
  ELSE
    v_recipient := v_tenancy.landlord_id;
  END IF;

  IF v_recipient IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_recipient,
      'Complaint #' || v_ticket.ticket_number || ' Status: ' || p_new_status,
      'Status updated to ' || p_new_status || '. ' || COALESCE(p_resolution_notes, ''),
      'maintenance_update',
      false,
      now()
    );
  END IF;

  -- Activity log
  INSERT INTO public.activity_logs (
    user_id,
    tenancy_id,
    action,
    details,
    created_at
  ) VALUES (
    v_caller,
    v_ticket.tenancy_id,
    'Maintenance Ticket Status Changed',
    jsonb_build_object(
      'ticket_id', p_ticket_id,
      'ticket_number', v_ticket.ticket_number,
      'previous_status', v_prev_status,
      'new_status', p_new_status,
      'notes', p_resolution_notes
    ),
    now()
  );

  RETURN jsonb_build_object('success', true, 'status', p_new_status);
END;
$$;

-- Function 3: Reopen Maintenance Complaint (Tenant requests rework)
CREATE OR REPLACE FUNCTION public.reopen_maintenance_complaint(
  p_ticket_id UUID,
  p_reopen_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL OR (v_tenancy.tenant_id != v_caller AND v_tenancy.landlord_id != v_caller) THEN
    RAISE EXCEPTION 'Unauthorized: Caller is not a tenancy participant';
  END IF;

  IF v_ticket.status != 'Resolved' THEN
    RAISE EXCEPTION 'Only resolved complaints can be reopened';
  END IF;

  IF trim(COALESCE(p_reopen_reason, '')) = '' THEN
    RAISE EXCEPTION 'A reason is required to reopen a resolved complaint';
  END IF;

  UPDATE public.maintenance_tickets
  SET 
    status = 'Reopened',
    reopened_at = now(),
    reopened_reason = p_reopen_reason,
    estimated_resolution = 'Reopened for inspection: ' || p_reopen_reason,
    updated_at = now()
  WHERE id = p_ticket_id;

  INSERT INTO public.maintenance_ticket_history (
    ticket_id,
    previous_status,
    new_status,
    changed_by,
    notes,
    created_at
  ) VALUES (
    p_ticket_id,
    'Resolved',
    'Reopened',
    v_caller,
    'Complaint reopened by tenant: ' || p_reopen_reason,
    now()
  );

  IF v_tenancy.landlord_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_tenancy.landlord_id,
      'Complaint #' || v_ticket.ticket_number || ' Reopened',
      'Tenant reopened complaint #' || v_ticket.ticket_number || '. Reason: ' || p_reopen_reason,
      'maintenance_update',
      false,
      now()
    );
  END IF;

  RETURN jsonb_build_object('success', true, 'status', 'Reopened');
END;
$$;

-- Function 4: Add Maintenance Ticket Message (Conversation thread)
CREATE OR REPLACE FUNCTION public.add_maintenance_ticket_message(
  p_ticket_id UUID,
  p_message TEXT,
  p_attachment_path TEXT DEFAULT NULL,
  p_attachment_name TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID;
  v_ticket RECORD;
  v_tenancy RECORD;
  v_sender_role TEXT;
  v_recipient UUID;
  v_msg_id UUID;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_ticket FROM public.maintenance_tickets WHERE id = p_ticket_id;
  IF v_ticket IS NULL THEN
    RAISE EXCEPTION 'Ticket not found';
  END IF;

  SELECT * INTO v_tenancy FROM public.tenancies WHERE id = v_ticket.tenancy_id;
  IF v_tenancy IS NULL THEN
    RAISE EXCEPTION 'Tenancy not found';
  END IF;

  IF v_caller = v_tenancy.tenant_id THEN
    v_sender_role := 'tenant';
    v_recipient := v_tenancy.landlord_id;
  ELSIF v_caller = v_tenancy.landlord_id THEN
    v_sender_role := 'landlord';
    v_recipient := v_tenancy.tenant_id;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Caller is neither tenant nor landlord';
  END IF;

  INSERT INTO public.maintenance_ticket_messages (
    ticket_id,
    sender_id,
    sender_role,
    message,
    attachment_path,
    attachment_name,
    created_at
  ) VALUES (
    p_ticket_id,
    v_caller,
    v_sender_role,
    p_message,
    p_attachment_path,
    p_attachment_name,
    now()
  ) RETURNING id INTO v_msg_id;

  -- Touch ticket updated_at
  UPDATE public.maintenance_tickets SET updated_at = now() WHERE id = p_ticket_id;

  -- Notify other party
  IF v_recipient IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id,
      title,
      message,
      notification_type,
      read_status,
      created_at
    ) VALUES (
      v_recipient,
      'New Message on Ticket #' || v_ticket.ticket_number,
      'Message from ' || v_sender_role || ': ' || substring(p_message from 1 for 100),
      'maintenance_update',
      false,
      now()
    );
  END IF;

  RETURN jsonb_build_object('success', true, 'message_id', v_msg_id);
END;
$$;

-- Realtime enablement
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_tickets;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_ticket_history;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_ticket_messages;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
