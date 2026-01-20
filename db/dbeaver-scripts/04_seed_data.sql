-- 1. Connect to your new tenant database (e.g. 'klokin_client')
-- 2. Run this script to insert sample data

-- Insert Sample Locations
INSERT INTO locations (name, latitude, longitude, radius_meters) VALUES
('Main Office', 9.4034, -0.8393, 150),
('Branch Office', 9.4050, -0.8400, 200)
ON CONFLICT (name) DO NOTHING;

-- Insert Sample Staff
INSERT INTO staff (user_id, name, department, active, allowed_locations) VALUES
('1001', 'John Staff', 'Admin', true, ARRAY['Main Office', 'Branch Office']),
('1002', 'Jane Employee', 'Finance', true, ARRAY['Main Office'])
ON CONFLICT (user_id) DO NOTHING;

-- Insert Admin User
-- Password is 'klokin_password'
-- Hash: $2b$10$QiiovRxeRd8aE9kG2Squ8eov.TEShIVq5h4BevSWya6rXLGAlnio
INSERT INTO admin_users (email, password_hash, name) VALUES
('admin@client.com', '$2b$10$QiiovRxeRd8aE9kG2Squ8eov.TEShIVq5h4BevSWya6rXLGAlnio', 'System Admin')
ON CONFLICT (email) DO NOTHING;

-- Verification
SELECT * FROM staff;
SELECT * FROM admin_users;
