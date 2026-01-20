# Klokin - Cloud-Based Attendance System

**Device-free attendance tracking with GPS verification and face recognition**

## 🌟 Features

- ✅ **Device-Free**: No physical clock-in machines required
- 📍 **GPS Location Verification**: Ensures staff are at approved locations
- 👤 **Face Recognition**: Biometric verification via CompreFace
- 🏢 **Multi-Tenant**: Each institution gets isolated database
- 📊 **Real-Time Analytics**: Live attendance dashboards
- 🔒 **Secure**: Bcrypt password hashing, PostgreSQL database
- 🌐 **Cloud-Based**: Deploy anywhere with Coolify

## 🏗️ Architecture

- **Backend**: Node.js + Express + PostgreSQL
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Face Recognition**: CompreFace API
- **Deployment**: Coolify (Docker-based)
- **Database**: PostgreSQL 15+ with multi-tenant architecture

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- CompreFace instance (for face recognition)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd klokin
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

4. **Initialize master database**
   ```bash
   node scripts/init-master.js
   ```

5. **Create your first tenant**
   ```bash
   node scripts/create-tenant.js \
     --subdomain=client \
     --name="Client Name" \
     --admin-email=admin@client.com \
     --admin-password=SecurePass123!
   ```

6. **Seed sample data (optional)**
   ```bash
   node scripts/seed-data.js --subdomain=client
   ```

7. **Start the server**
   ```bash
   npm start
   ```

8. **Access the application**
   - Staff Portal: `http://localhost:3000`
   - Admin Dashboard: `http://localhost:3000/stats`

## 📖 Documentation

- [Deployment Guide](DEPLOYMENT.md) - Complete deployment instructions
- [API Documentation](docs/API.md) - API endpoints reference
- [Database Schema](db/schema.sql) - Database structure

## 🗄️ Database Structure

### Master Database (`klokin_master`)
- `tenants` - Institution configurations

### Tenant Databases (`klokin_<subdomain>`)
- `staff` - Employee records
- `locations` - GPS-approved locations
- `attendance` - Daily attendance records
- `admin_users` - Admin credentials

## 🔐 Security Features

- **Password Hashing**: Bcrypt with configurable rounds
- **SQL Injection Protection**: Parameterized queries
- **Data Isolation**: Separate database per tenant
- **HTTPS**: SSL/TLS encryption (via Coolify)
- **GPS Verification**: Location-based access control

## 🌐 Multi-Tenant Setup

Each institution gets:
- Unique subdomain (e.g., `client.klokin.app`)
- Isolated PostgreSQL database
- Independent admin users
- Custom locations and staff

## 📊 Admin Dashboard Features

- Real-time attendance statistics
- Department-wise analysis
- Location-based reporting
- Individual staff attendance trends
- CSV export functionality
- Date range filtering

## 🛠️ Development

### Project Structure

```
klokin/
├── db/
│   ├── schema.sql           # Tenant database schema
│   ├── master-schema.sql    # Master database schema
│   ├── connection.js        # Database connection manager
│   └── queries.js           # Data access layer
├── middleware/
│   └── tenant.js            # Tenant identification
├── scripts/
│   ├── init-master.js       # Initialize master DB
│   ├── create-tenant.js     # Create new tenant
│   └── seed-data.js         # Seed sample data
├── utils/
│   └── auth.js              # Authentication utilities
├── assets/                  # Static assets
├── index.js                 # Main server file
├── index.html               # Staff portal
├── stats.html               # Admin dashboard
└── package.json
```

### Running Locally

```bash
# Development mode
npm start

# With Docker Compose
docker-compose up
```

## 🚢 Deployment

### Coolify Deployment

1. Push code to Git repository
2. Create new application in Coolify
3. Set environment variables
4. Deploy automatically

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions.

### Environment Variables

Required variables:
```env
PORT=3000
MASTER_DB_HOST=localhost
MASTER_DB_USER=klokin_admin
MASTER_DB_PASSWORD=***
TENANT_DB_USER=klokin_tenant
TENANT_DB_PASSWORD=***
COMPREFACE_API_KEY=***
COMPREFACE_URL=https://faces.klokin.app
```

## 📱 Usage

### Staff Clock-In Flow

1. Open staff portal on phone/browser
2. GPS automatically detects location
3. Enter User ID
4. System validates:
   - User exists and is active
   - Location is approved for user
   - Within allowed time window
5. Face verification (camera capture)
6. Attendance recorded

### Admin Dashboard

1. Login with admin credentials
2. View real-time statistics
3. Filter by date, department, or staff
4. Export attendance reports
5. Analyze individual staff trends

## 🔄 Migration from Google Sheets

This version uses PostgreSQL instead of Google Sheets. Key changes:

- ✅ Better performance and scalability
- ✅ Proper relational database structure
- ✅ Transaction support for data integrity
- ✅ Advanced querying and analytics
- ✅ Secure password storage with bcrypt

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

[Your License Here]

## 🙏 Acknowledgments

- CompreFace for face recognition
- PostgreSQL for robust database
- Coolify for easy deployment

## 📞 Support

For issues or questions:
- Email: support@klokin.app
- Website: https://klokin.app

---

**Built with ❤️ by Proodent IT Solutions**
