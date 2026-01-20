# DBeaver Complete Guide for Klokin

This guide explains how to manage your entire Klokin system using **only DBeaver**.

## 🚀 Concept: One Connection Per Database

> [!IMPORTANT]
> **PostgreSQL is Different!**
> Unlike MySQL, you cannot just "switch" active databases easily.
> **You must create a SEPARATE CONNECTION for each database you want to manage.**
>
> - Connection 1: Connects to `postgres` (for creating other DBs)
> - Connection 2: Connects to `klokin_master` (for managing tenants)
> - Connection 3: Connects to `klokin_client` (for managing client data)

---

## 🛠️ Step 1: Initial Setup

### 1.1 Connect to Default Server
1. Click **New Database Connection** (Plug icon).
2. Select **PostgreSQL**.
3. Enter details:
   - Host: `Your VPS IP` (e.g., 145.223.33.154)
   - Database: `postgres`
   - User/Password: Your credentials
4. Click **Finish**.
5. Rename this connection to **"Main Server"** (Right-click -> Rename).

### 1.2 Create Master Database
1. Expand **Main Server**.
2. Right-click **Databases** -> **Create New Database**.
3. Name: `klokin_master`.
4. Click **OK**.

---

## 🏗️ Step 2: Initialize Master Database

**You cannot run scripts on `klokin_master` from the "Main Server" connection!**

### 2.1 Create Connection for Master
1. Click **New Database Connection** again.
2. Enter details:
   - Host: `Your VPS IP`
   - Database: **`klokin_master`** (Type this manually!)
   - User/Password: Your credentials
3. Click **Finish**.
4. Rename this connection to **"Klokin Master DB"**.

### 2.2 Run Initialization Script
1. Expand **"Klokin Master DB"**.
2. Right-click on it -> **SQL Editor** -> **New SQL Script**.
3. **Drag and drop** `db/dbeaver-scripts/01_init_master_tables.sql` into the editor.
4. Press **Ctrl+Alt+X** (Execute Script).
5. Verify: Refresh the connection, check `Schemas` -> `public` -> `Tables`. You should see `tenants`.

---

## 🏢 Step 3: Add a New Client

### 3.1 Create Client Database
1. Go to **"Main Server"** connection.
2. Right-click **Databases** -> **Create New Database**.
3. Name: `klokin_client` (or your client's specific name).

### 3.2 Create Connection for Client
1. Click **New Database Connection**.
2. Details:
   - Database: **`klokin_client`**
3. Rename connection to **"Client: Client Name"**.

### 3.3 Initialize Client Tables
1. Right-click **"Client: Client Name"** -> **SQL Editor**.
2. Run `db/dbeaver-scripts/02_init_tenant_tables.sql`.

### 3.4 Register in Master
1. Go to **"Klokin Master DB"** connection.
2. Open SQL Editor.
3. Run `db/dbeaver-scripts/03_register_tenant.sql` (Edit the values first!).

---

## 📊 Summary of Connections

Your Database Navigator should eventually look like this:

- **Main Server** (connected to `postgres`) -> Use for creating new DBs
- **Klokin Master DB** (connected to `klokin_master`) -> Use for `tenants` table
- **Client: School A** (connected to `klokin_school_a`) -> Use for staff/attendance
- **Client: Company B** (connected to `klokin_company_b`) -> Use for staff/attendance

---
