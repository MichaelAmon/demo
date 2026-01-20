# Klokin PostgreSQL Deployment Guide

## 🎯 Overview

This guide walks you through deploying Klokin with PostgreSQL on your VPS using Coolify.

**Important Notes:**
- ✅ Clients access data **only through the web interface** (no direct database access)
- ✅ All databases use **standardized credentials** for simplicity
- ✅ Default username: `klokin_admin`, password: `klokin_password`
- ✅ You can change these in production for security

## 📋 Prerequisites

- VPS with PostgreSQL 15+ installed
- Coolify installed and configured
- Git repository access
- Domain/subdomain DNS configured (e.g., `client.klokin.app`)

---

## 🚀 Step 1: Prepare PostgreSQL

### 1.1 Install PostgreSQL (if not already installed)

```bash
# On Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 1.2 Create Database User

You only need **one database user** for all databases.

**Using DBeaver (Recommended)**

1. **Open DBeaver** and connect to your PostgreSQL server
   - Host: `localhost` (or your VPS IP)
   - Port: `5432`
   - Database: `postgres`
   - Username: `postgres`
   - Password: Your postgres password

2. **Create klokin_admin user**:
   - Right-click on **Users** → **Create New User**
   - Username: `klokin_admin`
   - Password: `klokin_password` (or your custom password)
   - Permissions tab: Check **Can create databases**
   - Click **Save**

3. **Grant privileges** (open SQL Editor):
   ```sql
   GRANT ALL PRIVILEGES ON DATABASE postgres TO klokin_admin;
   ```

**Using Command Line**

```bash
# Connect to PostgreSQL as postgres user
sudo -u postgres psql

# Create klokin_admin user
CREATE USER klokin_admin WITH PASSWORD 'klokin_password';
ALTER USER klokin_admin CREATEDB;

# Grant privileges
GRANT ALL PRIVILEGES ON DATABASE postgres TO klokin_admin;

# Exit
\q
```

> **Note**: This single user will be used for the master database and all tenant databases.

### 1.3 Configure PostgreSQL for Remote Access (if needed)

Edit `/etc/postgresql/15/main/postgresql.conf`:
```conf
listen_addresses = '*'
```

Edit `/etc/postgresql/15/main/pg_hba.conf`:
```conf
# Allow remote connections (Replace 0.0.0.0/0 with specific IPs for security)
host    all             all             0.0.0.0/0               md5
```

Restart PostgreSQL:
```bash
sudo systemctl restart postgresql
```

---

## 🔧 Step 2: Configure Environment Variables

### 2.1 Create `.env` file

Copy the example file and fill in your values:

```bash
cp .env.example .env
nano .env
```

Update these critical values:
```env
# Database Configuration (same credentials for all databases)
DB_USER=klokin_admin
DB_PASSWORD=klokin_password

# CompreFace credentials
COMPREFACE_API_KEY=your_actual_api_key
COMPREFACE_URL=https://faces.klokin.app

# Session secret (generate random string)
SESSION_SECRET=your_random_session_secret_here
```

### 2.2 For Coolify Deployment

In Coolify, set these environment variables:

```
PORT=3000
NODE_ENV=production
DEFAULT_TENANT=client

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=klokin_admin
DB_PASSWORD=klokin_password
MASTER_DB_NAME=klokin_master

# CompreFace
COMPREFACE_API_KEY=your_actual_api_key
COMPREFACE_URL=https://faces.klokin.app

# Security
BCRYPT_ROUNDS=10
SESSION_SECRET=your_random_session_secret
```

> **Security Note**: For production, you can change `DB_PASSWORD` to a more secure password. Just make sure it matches what you set in PostgreSQL.

---

## 🗄️ Step 3: Initialize Master Database

**Using DBeaver (Recommended - No Commands):**

1. Connect to your VPS/Localhost in DBeaver.
2. Create database `klokin_master`.
3. Open and run script: `db/dbeaver-scripts/01_init_master_tables.sql`.

*(See [DBEAVER_GUIDE.md](DBEAVER_GUIDE.md) for detailed screenshots and steps)*

---

## 🏢 Step 4: Create a New Tenant

**Using DBeaver (Recommended):**

1. Create database `klokin_client` (or your client's name).
2. Open and run script: `db/dbeaver-scripts/02_init_tenant_tables.sql` in the new database.
3. Open and run script: `db/dbeaver-scripts/03_register_tenant.sql` in `klokin_master`.
   - *Remember to edit the values in the script for your new client!*

---

## 🌱 Step 5: Seed Data (Optional)

**Using DBeaver:**

1. Connect to `klokin_client`.
2. Open and run script: `db/dbeaver-scripts/04_seed_data.sql`.

---

## 🌐 Step 6: Configure DNS

1. Go to your DNS provider (Namecheap, Cloudflare, etc.)
2. Add an **A Record**:
   - **Name**: `client`
   - **Data**: Your VPS IP Address

Result: `client.klokin.app` → Your VPS

> **Pro Tip**: To support all subdomains automatically, add a wildcard record:
> - **Name**: `*`
> - **Data**: Your VPS IP Address

---

## 🚀 Step 7: Deploy with Coolify

1. **Push your code** to GitHub/GitLab
2. In Coolify, create a new **Resource** (Application)
3. Select your repository
4. Set **Build Pack** to `Nixpacks`
5. Configure **Environment Variables** (from Step 2.2)
6. **Deploy**

---

## ✅ Step 8: Verify Deployment

### 8.1 Check Health

```bash
curl https://client.klokin.app/api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "...",
  "tenant": "client",
  "database": "klokin_client",
  "version": "1.0.0"
}
```

### 8.2 Test Staff Portal

Visit: `https://client.klokin.app`
- Allow location and camera access
- Try clocking in with a sample User ID (e.g., "1001")

### 8.3 Test Admin Dashboard

Visit: `https://client.klokin.app/stats`
- Login with: `admin@client.com` / `SecurePass123!`
- Verify you can see charts and data

---

## 🛠️ Troubleshooting

### Database Connection Issues

1. **Check if PostgreSQL is running**:
   ```bash
   sudo systemctl status postgresql
   ```

2. **Test connection manually**:
   ```bash
   psql -h localhost -U klokin_admin -d postgres
   ```

3. **Check logs**:
   ```bash
   docker logs <container_id>
   ```

### Tenant Not Found

1. **Check master database**:
   ```sql
   -- Connect to klokin_master
   SELECT * FROM tenants;
   ```

2. **Verify subdomain**:
   - Ensure the URL matches the `subdomain` column exactly.

### Admin Login Failed

1. **Reset password** (if using DBeaver):
   - Open `admin_users` table in `klokin_client` database
   - Update password hash manually or use script
   
   Or use the create tenant script again with existing subdomain (it updates the tenant info, but creating admin might skip if email exists):

   ```sql
   -- In DBeaver (klokin_client database)
   INSERT INTO admin_users (email, password_hash, name)
   VALUES ('actual.admin@client.com', '$2b$10$...your_hashed_password...', 'Actual Admin Name');
   ```

---

## 🧩 How to Add More Clients

Simply run the tenant creation script for any new client:

```bash
# New client: Client 2
node scripts/create-tenant.js \
  --subdomain=client2 \
  --name="Client 2 Name" \
  --admin-email=admin@client2.com \
  --admin-password=SecurePass456!
```

Then configure DNS: `client2.klokin.app` → Your VPS.

**No server restart required!** The system automatically detects the new tenant.
