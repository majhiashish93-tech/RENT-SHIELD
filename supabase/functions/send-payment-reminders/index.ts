// ====================================================================
// RentShield Phase 7: Scheduled Payment Reminders Edge Function
// Path: supabase/functions/send-payment-reminders/index.ts
//
// Security:
// - Requires either x-reminder-secret matching REMINDER_CRON_SECRET
//   or Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>.
// - Uses service_role solely on the server side.
// - Never claims email/SMS delivery unless a real provider confirms it.
// ====================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface ReminderSummary {
  success: boolean;
  created: number;
  skipped_paid: number;
  skipped_duplicate: number;
  failed: number;
  channel: 'in_app';
  ran_at: string;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const cronSecret = Deno.env.get('REMINDER_CRON_SECRET');

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ error: 'Server environment is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Strict server-side authorization
  const authHeader = req.headers.get('Authorization') || '';
  const providedSecret = req.headers.get('x-reminder-secret') || '';
  const authorizedBySecret = Boolean(cronSecret && providedSecret && providedSecret === cronSecret);
  const authorizedByServiceRole = Boolean(authHeader === `Bearer ${serviceRoleKey}`);

  if (!authorizedBySecret && !authorizedByServiceRole) {
    return new Response(JSON.stringify({ error: 'Unauthorized reminder trigger' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    let tenancyId: string | null = null;
    if (req.method === 'POST') {
      try {
        const body = await req.json();
        if (body && typeof body.tenancy_id === 'string' && body.tenancy_id.trim()) {
          tenancyId = body.tenancy_id.trim();
        }
      } catch {
        // Optional body omitted
      }
    }

    const { data, error } = await supabaseAdmin.rpc('generate_due_reminders', {
      p_tenancy_id: tenancyId,
    });

    if (error) {
      console.error('generate_due_reminders RPC error:', error.message);
      return new Response(
        JSON.stringify({ success: false, error: error.message }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const summary: ReminderSummary = {
      success: Boolean(data?.success),
      created: Number(data?.created || 0),
      skipped_paid: Number(data?.skipped_paid || 0),
      skipped_duplicate: Number(data?.skipped_duplicate || 0),
      failed: Number(data?.failed || 0),
      channel: 'in_app',
      ran_at: new Date().toISOString(),
    };

    // NOTE: Email/SMS delivery is intentionally disabled until a verified
    // provider (e.g. Resend / Twilio) and its credentials are configured as
    // Supabase Function Secrets. Do not report email/SMS as sent without
    // provider confirmation.

    return new Response(JSON.stringify(summary), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Unexpected reminder job error:', message);
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
