-- ====================================================================
-- RentShield Phase 3: Property Units & Landlord Portfolio Extension
-- Migration: 20261016_phase3_property_units.sql
-- ====================================================================

-- 1. Add description to properties if not exists
ALTER TABLE public.properties 
  ADD COLUMN IF NOT EXISTS description TEXT;

-- 2. Create Property Units Table
CREATE TABLE IF NOT EXISTS public.property_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  unit_number TEXT NOT NULL,
  bedrooms INT NOT NULL DEFAULT 1 CHECK (bedrooms >= 0),
  bathrooms INT NOT NULL DEFAULT 1 CHECK (bathrooms >= 0),
  monthly_rent NUMERIC(10, 2) NOT NULL CHECK (monthly_rent >= 0),
  occupancy_status TEXT NOT NULL DEFAULT 'vacant' CHECK (occupancy_status IN ('vacant', 'occupied', 'maintenance')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(property_id, unit_number)
);

-- 3. Link tenancies to property_units (optional FK for unit-level leasing)
ALTER TABLE public.tenancies 
  ADD COLUMN IF NOT EXISTS property_unit_id UUID REFERENCES public.property_units(id) ON DELETE SET NULL;

-- 4. Indexes for rapid lookups
CREATE INDEX IF NOT EXISTS idx_property_units_property ON public.property_units(property_id);
CREATE INDEX IF NOT EXISTS idx_property_units_status ON public.property_units(occupancy_status);
CREATE INDEX IF NOT EXISTS idx_tenancies_property_unit ON public.tenancies(property_unit_id);

-- 5. Row Level Security for property_units
ALTER TABLE public.property_units ENABLE ROW LEVEL SECURITY;

-- Landlords can view, insert, update, delete units for properties they own
DROP POLICY IF EXISTS "Landlords manage their property units" ON public.property_units;
CREATE POLICY "Landlords manage their property units"
  ON public.property_units FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = public.property_units.property_id
      AND p.landlord_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = public.property_units.property_id
      AND p.landlord_id = auth.uid()
    )
  );

-- Tenants can view the unit assigned to their active or past tenancy
DROP POLICY IF EXISTS "Tenants view their leased unit" ON public.property_units;
CREATE POLICY "Tenants view their leased unit"
  ON public.property_units FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tenancies t
      WHERE t.property_unit_id = public.property_units.id
      AND t.tenant_id = auth.uid()
    )
  );

-- Enable Realtime for property_units
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.property_units;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
