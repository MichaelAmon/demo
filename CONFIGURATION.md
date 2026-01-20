# Klokin Configuration Summary

## 🎯 Simplified Architecture

Your Klokin system has been configured with a **simplified, production-ready setup**:

### Key Design Decisions

1. **Client Access**: Web interface only (no direct database access for clients)
2. **Database Credentials**: Standardized across all databases for simplicity
3. **Default Credentials**:
   - Username: `klokin_admin`
   - Password: `klokin_password`

---

## 🗄️ Database Structure

### Single User for All Databases

```
PostgreSQL User: klokin_admin
Password: klokin_password
Permissions: Can create databases
```

This user is used for:
- ✅ Master database (`klokin_master`)
- ✅ All tenant databases (`klokin_client`, `klokin_client2`, etc.)

### Database Hierarchy

```
klokin_master (tenant management)
  ├── tenants table (tracks all institutions)
  │
klokin_client (Your Institution Name)
  ├── staff
  ├── locations
  ├── attendance
  └── admin_users
  │
klokin_client2 (Another Institution)
  ├── staff
  ├── locations
  ├── attendance
  └── admin_users
```

---

## 🌐 Client Access Model

### What Clients Can Do

**Staff Portal** (`https://client.klokin.app`):
- ✅ Clock in/out with face verification
- ✅ GPS location validation
- ✅ Real-time attendance recording

**Admin Dashboard** (`https://client.klokin.app/stats`):
- ✅ View attendance statistics
- ✅ Filter by date, department, staff
- ✅ Export data to CSV
- ✅ Individual staff analysis
- ✅ Real-time charts and analytics

### What Clients Cannot Do

- ❌ Direct database access
- ❌ SQL queries
- ❌ Database management
- ❌ User creation (handled by you)

---

## 🔐 Security Model

### Database Level

- **Single standardized user** for all databases
- **Password**: Can be changed in production
- **Network**: PostgreSQL only accessible from localhost (or your VPS)
- **Firewall**: Block external PostgreSQL connections

### Application Level

- **Admin passwords**: Bcrypt hashed (10 rounds)
- **Session management**: Secure session secrets
- **HTTPS**: Enforced via Coolify/Let's Encrypt
- **CORS**: Restricted to klokin.app subdomains

### Data Isolation

- **Tenant separation**: Each institution has own database
- **Subdomain routing**: Automatic tenant identification
- **No cross-tenant access**: Middleware enforces isolation

---

## 📝 Environment Variables

### Required Variables

```env
# Server
PORT=3000
NODE_ENV=production
DEFAULT_TENANT=client

# Database (same for all databases)
DB_HOST=localhost
DB_PORT=5432
DB_USER=klokin_admin
DB_PASSWORD=klokin_password
MASTER_DB_NAME=klokin_master

# CompreFace
COMPREFACE_API_KEY=your_api_key
COMPREFACE_URL=https://faces.klokin.app

# Security
BCRYPT_ROUNDS=10
SESSION_SECRET=your_random_secret
```

### Where to Set

1. **Local Development**: `.env` file
2. **Production (Coolify)**: Environment Variables in Coolify UI
3. **Docker**: `docker-compose.yml` or runtime environment

---

## 🚀 Deployment Workflow

### 1. Initial Setup (One Time)

```bash
# 1. Create database user in PostgreSQL
CREATE USER klokin_admin WITH PASSWORD 'klokin_password';
ALTER USER klokin_admin CREATEDB;

# 2. Initialize master database
node scripts/init-master.js

# 3. Create first tenant
node scripts/create-tenant.js \
  --subdomain=client \
  --name="Client Name" \
  --admin-email=admin@client.com \
  --admin-password=SecurePass123!

# 4. Seed sample data (optional)
node scripts/seed-data.js --subdomain=client
```

### 2. Adding New Institutions

```bash
# Create new tenant (automatic database creation)
node scripts/create-tenant.js \
  --subdomain=client2 \
  --name="Client 2 Name" \
  --admin-email=admin@client2.com \
  --admin-password=SecurePass456!

# Configure DNS
# client2.klokin.app → Your VPS IP

# Done! System automatically routes to correct database
```

### 3. Managing Data

**Add Locations** (via DBeaver or scripts):
```sql
INSERT INTO locations (name, latitude, longitude, radius_meters)
VALUES ('Main Office', 9.4034, -0.8393, 150);
```

**Add Staff**:
```sql
INSERT INTO staff (user_id, name, department, active, allowed_locations)
VALUES ('1001', 'John Doe', 'Admin', true, ARRAY['Main Office']);
```

**Create Admin Users** (via script):
```bash
node scripts/create-admin.js
```

---

## 📊 Data Flow

### Clock-In Process

```
1. User visits: client.klokin.app
   ↓
2. Middleware extracts subdomain: "client"
   ↓
3. Query master DB: SELECT * FROM tenants WHERE subdomain='client'
   ↓
4. Get tenant config: {database_name: 'klokin_client', ...}
   ↓
5. Connect to tenant DB using klokin_admin credentials
   ↓
6. User enters User ID
   ↓
7. Query: SELECT * FROM staff WHERE user_id='1001'
   ↓
8. Validate: active=true, location allowed
   ↓
9. GPS check: within approved radius
   ↓
10. Face verification: CompreFace API
   ↓
11. Record attendance: INSERT INTO attendance...
   ↓
12. Response: "Clock-in successful!"
```

### Admin Dashboard Access

```
1. Admin visits: client.klokin.app/stats
   ↓
2. Login with email/password
   ↓
3. Verify: SELECT * FROM admin_users WHERE email=...
   ↓
4. Check password: bcrypt.compare(password, hash)
   ↓
5. Load dashboard: Query attendance, staff, locations
   ↓
6. Display charts and statistics
   ↓
7. Export: Generate CSV from query results
```

---

## 🔄 Backup Strategy

### Automated Backups (Recommended)

```bash
# Daily backup script
#!/bin/bash
DATE=$(date +%Y%m%d)

# Backup master database
pg_dump -h localhost -U klokin_admin klokin_master > \
  /backups/master_$DATE.sql

# Backup all tenant databases
for db in $(psql -h localhost -U klokin_admin -d postgres -t -c \
  "SELECT datname FROM pg_database WHERE datname LIKE 'klokin_%'"); do
  pg_dump -h localhost -U klokin_admin $db > \
    /backups/${db}_$DATE.sql
done

# Keep last 30 days
find /backups -name "*.sql" -mtime +30 -delete
```

### Manual Backup (DBeaver)

1. Right-click database → Tools → Backup
2. Choose location and format
3. Click Start

---

## 📈 Scaling Considerations

### Current Setup (Single Server)

- ✅ Good for: 10-50 institutions, 1000s of users
- ✅ Simple to manage
- ✅ Low cost
- ⚠️ Single point of failure

### Future Scaling Options

1. **Database Replication**
   - Primary-replica setup
   - Read replicas for analytics

2. **Load Balancing**
   - Multiple app servers
   - Nginx load balancer

3. **Database Sharding**
   - Separate DB servers per region
   - Update tenant config with different hosts

4. **Managed PostgreSQL**
   - AWS RDS, Google Cloud SQL
   - Automatic backups and scaling

---

## 🎯 Production Checklist

Before going live:

- [ ] Change `DB_PASSWORD` to strong password
- [ ] Set secure `SESSION_SECRET`
- [ ] Configure firewall (block external PostgreSQL)
- [ ] Set up automated backups
- [ ] Configure SSL certificates (Coolify handles this)
- [ ] Test all features with real data
- [ ] Create production admin users
- [ ] Remove sample data
- [ ] Set up monitoring (optional)
- [ ] Document institution-specific procedures

---

## 💡 Tips & Best Practices

1. **Password Management**
   - Use strong passwords for production
   - Store in secure password manager
   - Never commit to Git

2. **Database Maintenance**
   - Run `VACUUM ANALYZE` weekly
   - Monitor database sizes
   - Check for slow queries

3. **Monitoring**
   - Check Coolify logs regularly
   - Monitor disk space
   - Track active connections

4. **Client Support**
   - Provide admin training
   - Document clock-in process
   - Create FAQ for common issues

5. **Updates**
   - Test in staging first
   - Backup before updates
   - Use Git tags for versions

---

## 📞 Quick Reference

### Connection Details

```
Database Host: localhost (or VPS IP)
Database Port: 5432
Database User: klokin_admin
Database Password: klokin_password
```

### Important URLs

```
Master Database: klokin_master
Tenant Database: klokin_<subdomain>
Staff Portal: https://<subdomain>.klokin.app
Admin Dashboard: https://<subdomain>.klokin.app/stats
```

### Common Commands

```bash
# Initialize master DB
node scripts/init-master.js

# Create tenant
node scripts/create-tenant.js --subdomain=client --name="Client Name"

# Seed data
node scripts/seed-data.js --subdomain=client

# Check databases
psql -h localhost -U klokin_admin -d postgres -c "\l"

# Backup database
pg_dump -h localhost -U klokin_admin klokin_client > backup.sql
```

---

**Your Klokin system is now configured for production deployment! 🎉**
