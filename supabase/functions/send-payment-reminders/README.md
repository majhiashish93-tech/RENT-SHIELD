# Scheduled Payment Reminders (Phase 7)

This Supabase Edge Function triggers timezone-aware, deduplicated in-app payment reminders for upcoming and overdue rent obligations and utility bills.

## 1. Apply the Database Migration
Run `supabase/migrations/20261228_phase7_documents_notifications_reminders.sql` in your Supabase SQL Editor first. It creates:
- `profiles.timezone` (defaults to `'Asia/Kolkata'`)
- Upgraded `rental_documents` columns & private `rental-documents` bucket policies
- Upgraded `notifications` columns, deduplication index, and hardened RLS
- `payment_reminder_logs` table (unique `dedupe_key` + retry tracking)
- `public.generate_due_reminders(p_tenancy_id UUID DEFAULT NULL)` RPC

## 2. Deploy the Edge Function & Secret
```bash
supabase secrets set REMINDER_CRON_SECRET="<strong-random-secret>"
supabase functions deploy send-payment-reminders
```

## 3. Schedule Daily Execution (pg_cron example)
```sql
SELECT cron.schedule(
  'rentshield-daily-payment-reminders',
  '0 3 * * *', -- 03:00 UTC = 08:30 IST daily
  $$
  SELECT net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/send-payment-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-reminder-secret', '<same-strong-random-secret>'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Alternatively, if you prefer Postgres-only scheduling with no HTTP call:
```sql
SELECT cron.schedule(
  'rentshield-daily-payment-reminders-sql',
  '0 3 * * *',
  $$ SELECT public.generate_due_reminders(); $$
);
```

## 4. Email / SMS Providers (Not Yet Configured)
Reminders currently deliver as **in-app notifications only**. Email or SMS delivery is intentionally disabled until a real provider (such as Resend, Postmark, or Twilio) and its API keys are configured as Supabase Function Secrets.
