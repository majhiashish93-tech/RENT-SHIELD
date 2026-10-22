# RentShield — Smart Rental Management & Tenant Protection Platform

A comprehensive, production-grade rental management and tenant protection system built with React, TypeScript, Tailwind CSS, and Supabase.

---

## 🚀 Key Features

* **Rent Obligations & Multi-Unit Ledger**:
  * Real monthly rent obligations linked to tenancies and property units.
  * Explicit unit tagging (`Unit 4B`, `Unit 1`), contract rent due, collected amounts, and dynamically derived pending dues.
  * Overdue status automatically calculated from due date and remaining balance.

* **Offline Payment Audit Trail**:
  * Record offline payments via UPI, NetBanking, Cheque, or Cash with audit tokens and UTR references.
  * Immutable payment transactions with audit logging and full reversal/correction safeguards.
  * Instant printable and downloadable receipt slips with application audit timestamps.

* **Metered Utility Bill Management**:
  * Real electricity, water, gas, and society maintenance invoices.
  * Partial payment support, remaining balance tracking, and tenant unit association.

* **Security Deposit Protection**:
  * Full deposit custody tracking (original deposit, itemized deductions with reason codes, refunds recorded, and balance held).
  * Direct synchronization with tenant and landlord financial dashboards.

* **Tenancy & Property Management**:
  * Multi-unit properties, floor plans, bedrooms/bathrooms, and live occupancy rates.
  * Tenant invitation tokens with 1-click invite link generation.

---

## 🛠️ Tech Stack

* **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
* **Backend / Database**: Supabase PostgreSQL, Row-Level Security (RLS), Database RPCs
* **Formatting**: India Standard INR currency formatting (`formatINR`) and date conventions

---

## 📦 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build for Production
```bash
npm run build
```

---

## 📄 License
MIT License.
