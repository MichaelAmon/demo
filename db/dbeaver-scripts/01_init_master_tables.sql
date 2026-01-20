-- =========================================================
-- SCRIPT: 01_init_master_tables.sql
-- PURPOSE: Initialize the Master Database
-- IMPORTANT: Make sure you are connected to table 'klokin_master'
-- =========================================================

-- 0. Cleanup (Optional - helps avoid "relation does not exist" errors on re-runs)
DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
DROP INDEX IF EXISTS idx_tenants_subdomain;
DROP INDEX IF EXISTS idx_tenants_active;
-- DROP TABLE IF EXISTS tenants; -- Uncomment this line if you want to completely RESET the table data

-- 1. Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Tenants Table
CREATE TABLE IF NOT EXISTS public.tenants (
  id SERIAL PRIMARY KEY,
  subdomain VARCHAR(100) UNIQUE NOT NULL,
  database_name VARCHAR(100) UNIQUE NOT NULL,
  institution_name VARCHAR(255) NOT NULL,
  active BOOLEAN DEFAULT true,
  db_host VARCHAR(255) DEFAULT 'localhost',
  db_port INTEGER DEFAULT 5432,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create Indexes
CREATE INDEX IF NOT EXISTS idx_tenants_subdomain ON public.tenants(subdomain);
CREATE INDEX IF NOT EXISTS idx_tenants_active ON public.tenants(active);

-- 4. Create Timestamp Function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Create Trigger
CREATE TRIGGER update_tenants_updated_at 
BEFORE UPDATE ON public.tenants
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. Add Comments
COMMENT ON TABLE public.tenants IS 'Stores tenant/institution configurations and database mappings';

-- 7. Verify Success
SELECT 'Master Database Initialized Successfully' as status, count(*) || ' tenants found' as count FROM public.tenants;
