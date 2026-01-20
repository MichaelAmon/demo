-- 1. Connect to 'klokin_master' database
-- 2. Edit values below for your new client
-- 3. Run script

INSERT INTO tenants (
    subdomain, 
    database_name, 
    institution_name, 
    db_host, 
    db_port
) VALUES (
    'client',              -- REPLACE with actual subdomain (e.g., 'school1')
    'klokin_client',       -- REPLACE with actual database name
    'Client Name',         -- REPLACE with actual client name
    NULL,                  -- KEEP NULL: This allows the app to use the DB_HOST env var (e.g., 'postgres' in Docker)
    5432
)
ON CONFLICT (subdomain) DO UPDATE 
SET database_name = EXCLUDED.database_name,
    institution_name = EXCLUDED.institution_name,
    updated_at = CURRENT_TIMESTAMP;

-- Verification
SELECT * FROM tenants WHERE subdomain = 'client';
