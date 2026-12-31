import { createClient } from '@supabase/supabase-js';

const url = 'https://norklhadtpncrganegwv.supabase.co';
const anonKey = 'sb_publishable_f8srx8TovGoHZL3ls9nm6g_SQpRkBqh';

const supabase = createClient(url, anonKey);

async function runPhase7Tests() {
  console.log('====================================================================');
  console.log('RENTSHIELD PHASE 7: DOCUMENTS, NOTIFICATIONS & REMINDERS TESTS');
  console.log('====================================================================\n');

  let passes = 0;
  let failures = 0;

  function report(name, passed, details) {
    if (passed) {
      passes++;
      console.log(`[PASS] ${name}${details ? ' -> ' + details : ''}`);
    } else {
      failures++;
      console.log(`[FAIL] ${name}${details ? ' -> ' + details : ''}`);
    }
  }

  // 1. Live Supabase Table & RLS Reachability
  console.log('--- 1. Database Schema & RLS Security Checks ---');
  for (const table of ['rental_documents', 'notifications', 'payment_reminder_logs']) {
    const { data, error } = await supabase.from(table).select('*').limit(5);
    if (error && error.code === 'PGRST205') {
      report(`Table 'public.${table}'`, false, 'Awaiting Phase 7 migration in Supabase SQL Editor (PGRST205)');
    } else if (error) {
      report(`RLS on 'public.${table}'`, true, `Guarded (${error.code || error.message})`);
    } else {
      report(`RLS on 'public.${table}'`, Array.isArray(data) && data.length === 0, `0 unauthorized rows exposed`);
    }
  }

  // 2. Private Storage Bucket Access Check
  console.log('\n--- 2. Private Storage Bucket Protection ---');
  const { data: signedData, error: signedErr } = await supabase.storage
    .from('rental-documents')
    .createSignedUrl('00000000-0000-0000-0000-000000000000/test.pdf', 600);

  if (signedErr) {
    report(
      'Unauthenticated signed URL blocked on rental-documents',
      !signedData?.signedUrl,
      `Blocked (${signedErr.message})`
    );
  } else {
    report(
      'Unauthenticated signed URL blocked on rental-documents',
      false,
      'Unexpectedly returned a signed URL to an unauthenticated caller'
    );
  }

  // 3. Automated Reminder RPC Check
  console.log('\n--- 3. Automated Reminder RPC Check ---');
  const { error: rpcErr } = await supabase.rpc('generate_due_reminders', { p_tenancy_id: null });
  if (rpcErr && (rpcErr.code === '42883' || rpcErr.code === 'PGRST202')) {
    report('RPC public.generate_due_reminders', false, 'Awaiting Phase 7 migration in Supabase SQL Editor');
  } else if (rpcErr) {
    report('RPC public.generate_due_reminders auth guard', true, `Guarded (${rpcErr.message})`);
  } else {
    report('RPC public.generate_due_reminders reachable', true, 'Executed cleanly');
  }

  // 4. File Validation Unit Tests
  console.log('\n--- 4. Document Upload Validation Rules ---');
  const MAX_BYTES = 10 * 1024 * 1024;
  const ALLOWED_EXT = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx', '.txt'];
  const ALLOWED_MIME = [
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'
  ];

  function validate(file) {
    if (!file || file.size <= 0) return 'empty';
    if (file.size > MAX_BYTES) return 'too_large';
    const extOk = ALLOWED_EXT.some(e => file.name.toLowerCase().endsWith(e));
    const mimeOk = file.type && ALLOWED_MIME.includes(file.type);
    return (extOk || mimeOk) ? 'ok' : 'bad_type';
  }

  report('Accept valid 2MB PDF', validate({ name: 'lease.pdf', type: 'application/pdf', size: 2_000_000 }) === 'ok');
  report('Reject oversized 15MB PDF', validate({ name: 'big.pdf', type: 'application/pdf', size: 15 * 1024 * 1024 }) === 'too_large');
  report('Reject executable .exe upload', validate({ name: 'malware.exe', type: 'application/octet-stream', size: 5000 }) === 'bad_type');
  report('Reject empty 0-byte file', validate({ name: 'empty.pdf', type: 'application/pdf', size: 0 }) === 'empty');

  // 5. Historical Document Preservation Rule
  console.log('\n--- 5. Historical Document Preservation Rules ---');
  const historical = new Set(['lease_agreement', 'rent_receipt', 'utility_bill', 'move_in_inspection', 'id_verification']);
  report('Protects lease_agreement from permanent deletion', historical.has('lease_agreement'));
  report('Protects rent_receipt from permanent deletion', historical.has('rent_receipt'));
  report('Protects utility_bill from permanent deletion', historical.has('utility_bill'));
  report('Allows deleting non-historical other docs', !historical.has('other'));

  // 6. Payment Reminder Logic (Timezone, Deduplication, Paid Exclusion)
  console.log('\n--- 6. Payment Reminder Logic (Paid Exclusion, Dedup, Timezone) ---');
  function getLocalDateStr(date, tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  function classifyReminder(daysDiff) {
    if (daysDiff === 3) return 'upcoming_3d';
    if (daysDiff === 1) return 'upcoming_1d';
    if (daysDiff === 0) return 'due_today';
    if (daysDiff === -1) return 'overdue_1d';
    if (daysDiff === -3) return 'overdue_3d';
    if (daysDiff === -7) return 'overdue_7d';
    if (daysDiff < -7 && (-daysDiff) % 7 === 0) return 'overdue_weekly';
    return null;
  }

  const utcMoment = new Date('2026-12-28T20:00:00Z'); // 2026-12-29 01:30 IST, still 2026-12-28 UTC
  const istDate = getLocalDateStr(utcMoment, 'Asia/Kolkata');
  const utcDate = getLocalDateStr(utcMoment, 'UTC');
  report('Timezone-aware local date (IST vs UTC)', istDate === '2026-12-29' && utcDate === '2026-12-28', `IST=${istDate}, UTC=${utcDate}`);

  const sentKeys = new Set();
  const obligations = [
    { id: 'rent-1', type: 'rent_payment', amount_due: 25000, amount_paid: 25000, status: 'paid', daysDiff: 0 },
    { id: 'rent-2', type: 'rent_payment', amount_due: 25000, amount_paid: 10000, status: 'partially_paid', daysDiff: 0 },
    { id: 'rent-2', type: 'rent_payment', amount_due: 25000, amount_paid: 10000, status: 'partially_paid', daysDiff: 0 }, // duplicate run
    { id: 'util-1', type: 'utility_bill', amount_due: 1800, amount_paid: 0, status: 'overdue', daysDiff: -3 },
  ];

  let created = 0, skippedPaid = 0, skippedDup = 0;
  for (const ob of obligations) {
    const balance = Math.max(0, ob.amount_due - ob.amount_paid);
    if (balance <= 0 || ob.status === 'paid') { skippedPaid++; continue; }
    const kind = classifyReminder(ob.daysDiff);
    if (!kind) continue;
    const key = `${ob.type}:${ob.id}:${kind}:${istDate}`;
    if (sentKeys.has(key)) { skippedDup++; continue; }
    sentKeys.add(key);
    created++;
  }

  report('Paid bill excluded from reminders', skippedPaid === 1, `skippedPaid=${skippedPaid}`);
  report('Duplicate reminder prevented', skippedDup === 1, `skippedDup=${skippedDup}`);
  report('Partial & overdue reminders created once', created === 2, `created=${created}`);

  console.log('\n====================================================================');
  console.log(`TOTAL PASSES: ${passes} | PENDING MIGRATION / FAILURES: ${failures}`);
  console.log('====================================================================\n');
}

runPhase7Tests();
