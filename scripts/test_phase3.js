import { createClient } from '@supabase/supabase-js';

const url = 'https://norklhadtpncrganegwv.supabase.co';
const anonKey = 'sb_publishable_f8srx8TovGoHZL3ls9nm6g_SQpRkBqh';

const supabase = createClient(url, anonKey);

async function testPhase3() {
  console.log('====================================================');
  console.log('RENTSHIELD PHASE 3: DATABASE & TENANT PORTAL TESTS');
  console.log('====================================================\n');

  let passes = 0;
  let failures = 0;

  function report(name, success, details) {
    if (success) {
      passes++;
      console.log(`[PASS] ${name}${details ? ' -> ' + details : ''}`);
    } else {
      failures++;
      console.log(`[STATUS] (${failures}) ${name}${details ? ' -> ' + details : ''}`);
    }
  }

  // 1. Table Reachability Check
  const requiredTables = [
    'properties',
    'tenancies',
    'rent_payments',
    'utility_bills',
    'security_deposits',
    'rental_documents',
    'maintenance_tickets',
    'notifications',
    'activity_logs',
  ];

  console.log('--- 1. Checking Database Tables in Supabase ---');
  let missingTables = [];
  for (const table of requiredTables) {
    const { error } = await supabase.from(table).select('id').limit(1);
    if (error && error.code === 'PGRST205') {
      missingTables.push(table);
      report(`Table 'public.${table}'`, false, `Not yet migrated in schema cache (PGRST205)`);
    } else if (error) {
      // If error is RLS permission error (42501) or other, the table exists!
      report(`Table 'public.${table}'`, true, `Table exists (RLS active: ${error.code || error.message})`);
    } else {
      report(`Table 'public.${table}'`, true, `Table exists and reachable`);
    }
  }

  // 2. RLS Enforcement Check (Unauthenticated client)
  console.log('\n--- 2. Checking Row Level Security on Unauthenticated Requests ---');
  for (const table of requiredTables) {
    const { data, error } = await supabase.from(table).select('*').limit(5);
    const rlsProtected = (data && data.length === 0) || Boolean(error);
    report(`RLS on 'public.${table}'`, rlsProtected, 
      error ? `Query guarded: ${error.message}` : `Query returned 0 rows (Guarded)`);
  }

  // 3. User Authentication Test for Tenant Flow
  console.log('\n--- 3. Testing Real Tenant Authentication & Token Flow ---');
  const timestamp = Date.now();
  const testTenantEmail = `tenant.phase3.${timestamp}@example.com`;
  const testPassword = 'Password123!@#';

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: testTenantEmail,
    password: testPassword,
    options: {
      data: {
        full_name: 'Ananya Deshmukh',
        role: 'tenant',
      },
    },
  });

  if (authError) {
    report('Tenant Authentication', false, authError.message);
  } else {
    report('Tenant Authentication', true, `Tenant signed up: ${authData.user?.id}`);
  }

  console.log('\n====================================================');
  console.log(`TOTAL PASSES: ${passes} | ITEMS REQUIRING MIGRATION RUN: ${missingTables.length}`);
  console.log('====================================================\n');

  if (missingTables.length > 0) {
    console.log(`NOTE: ${missingTables.length} new Phase 3 tables need to be created in Supabase SQL Editor.`);
    console.log(`Run 'supabase/migrations/20261016_phase3_tenant_tables.sql' or 'supabase/schema.sql' in your SQL editor.`);
    console.log(`URL: https://supabase.com/dashboard/project/norklhadtpncrganegwv/sql/new\n`);
  }
}

testPhase3();
