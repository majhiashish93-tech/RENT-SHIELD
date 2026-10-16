# RentShield Supabase Setup Guide

This guide walks you through connecting RentShield to your real Supabase backend in under 2 minutes.

---

## 1. Create a Supabase Project

1. Visit [supabase.com](https://supabase.com) and sign in or create a free account.
2. Click **"New project"**.
3. Set your project name to `RentShield` and choose your preferred database password and region (e.g. `ap-south-1` for Mumbai, India).

---

## 2. Copy Your API Keys

1. In your Supabase dashboard, navigate to **Project Settings** (gear icon) -> **API**.
2. Find the **Project URL** and copy it (e.g., `https://xyzcompany.supabase.co`).
3. Under **Project API keys**, find the `anon` / `public` key and copy it.
   > **SECURITY WARNING:** Never copy or share the `service_role` key in frontend code.

---

## 3. Create `.env.local`

Create a file named `.env.local` in the root of the RentShield project with your credentials:

```bash
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 4. Run the Database Migration

1. In your Supabase dashboard, click on the **SQL Editor** tab on the left sidebar.
2. Click **"New query"**.
3. Open `supabase/schema.sql` (or copy the contents) and paste it into the SQL editor.
4. Click **Run** (or press Ctrl + Enter).
5. You should see a success message: `Success. No rows returned`.

This creates:
- The `profiles` table with foreign key to `auth.users(id)`.
- Row Level Security (RLS) policies allowing users to view and update only their own profile.
- A tamper-proof database trigger preventing users from changing their role to gain unauthorized access.
- An automatic trigger that provisions new user profiles upon registration.

---

## 5. Email Verification Settings (Optional)

In your Supabase Dashboard:
- Go to **Authentication** -> **Providers** -> **Email**.
- If **"Confirm email"** is turned **ON**, users must check their email inbox and click the verification link before signing in.
- If **"Confirm email"** is turned **OFF**, users are signed in immediately after registration.
- RentShield seamlessly supports both modes!

---

## 6. Restart the Dev Server

After creating or updating `.env.local`:
```bash
npm run dev
```
RentShield will automatically detect your Supabase project and provide real authentication and role-based access!
