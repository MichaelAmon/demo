// Script to seed initial data for a tenant
import pg from 'pg';
import dotenv from 'dotenv';
import { hashPassword } from '../utils/auth.js';

dotenv.config();

const { Client } = pg;

// Parse command line arguments
const args = process.argv.slice(2);
const getArg = (name) => {
    const arg = args.find(a => a.startsWith(`--${name}=`));
    return arg ? arg.split('=')[1] : null;
};

const subdomain = getArg('subdomain');

if (!subdomain) {
    console.error('Usage: node seed-data.js --subdomain=<subdomain>');
    console.error('Example: node seed-data.js --subdomain=client');
    process.exit(1);
}

const databaseName = `klokin_${subdomain}`;

// Sample data
const sampleLocations = [
    { name: 'Main Office', latitude: 9.4034, longitude: -0.8393, radius: 150 },
    { name: 'Branch Office', latitude: 9.4050, longitude: -0.8400, radius: 200 },
    { name: 'Field Office', latitude: 9.4100, longitude: -0.8500, radius: 100 }
];

const sampleStaff = [
    {
        userId: '1001',
        name: 'John Mensah',
        department: 'Administration',
        allowedLocations: ['Main Office', 'Branch Office']
    },
    {
        userId: '1002',
        name: 'Mary Adjei',
        department: 'Finance',
        allowedLocations: ['Main Office']
    },
    {
        userId: '1003',
        name: 'Kwame Asante',
        department: 'Operations',
        allowedLocations: ['Main Office', 'Field Office']
    },
    {
        userId: '1004',
        name: 'Ama Boateng',
        department: 'Human Resources',
        allowedLocations: ['Main Office', 'Branch Office']
    },
    {
        userId: '1005',
        name: 'Kofi Owusu',
        department: 'IT',
        allowedLocations: ['Main Office', 'Branch Office', 'Field Office']
    }
];

async function seedData() {
    console.log(`\n🌱 Seeding data for tenant: ${subdomain}`);
    console.log(`   Database: ${databaseName}\n`);

    const client = new Client({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        database: databaseName,
        user: process.env.DB_USER || 'klokin_admin',
        password: process.env.DB_PASSWORD || 'klokin_password'
    });

    try {
        await client.connect();
        console.log('✅ Connected to database');

        // Seed locations
        console.log('\n📍 Seeding locations...');
        for (const loc of sampleLocations) {
            await client.query(
                `INSERT INTO locations (name, latitude, longitude, radius_meters)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (name) DO NOTHING`,
                [loc.name, loc.latitude, loc.longitude, loc.radius]
            );
            console.log(`   ✓ ${loc.name}`);
        }

        // Seed staff
        console.log('\n👥 Seeding staff...');
        for (const staff of sampleStaff) {
            await client.query(
                `INSERT INTO staff (user_id, name, department, active, allowed_locations)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id) DO NOTHING`,
                [staff.userId, staff.name, staff.department, true, staff.allowedLocations]
            );
            console.log(`   ✓ ${staff.name} (${staff.userId})`);
        }

        // Create additional admin users if needed
        console.log('\n👤 Creating sample admin users...');
        const sampleAdmins = [
            { email: 'admin@example.com', password: 'Admin123!', name: 'System Administrator' },
            { email: 'hr@example.com', password: 'HR123!', name: 'HR Manager' }
        ];

        for (const admin of sampleAdmins) {
            const passwordHash = await hashPassword(admin.password);
            await client.query(
                `INSERT INTO admin_users (email, password_hash, name)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO NOTHING`,
                [admin.email, passwordHash, admin.name]
            );
            console.log(`   ✓ ${admin.email} (password: ${admin.password})`);
        }

        await client.end();

        console.log('\n✨ Data seeding complete!');
        console.log(`\n📋 Sample credentials:`);
        console.log(`   Admin Login: admin@example.com / Admin123!`);
        console.log(`   HR Login: hr@example.com / HR123!`);
        console.log(`\n   Sample Staff IDs: 1001, 1002, 1003, 1004, 1005`);
        console.log('');

    } catch (error) {
        console.error('❌ Error seeding data:', error);
        process.exit(1);
    }
}

seedData();
