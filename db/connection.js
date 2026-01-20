// Database connection pool manager with multi-tenant support
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Connection pools cache
const pools = new Map();

// Master database pool for tenant management
let masterPool = null;

/**
 * Initialize master database connection pool
 */
export function initMasterPool() {
  if (masterPool) return masterPool;

  masterPool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.MASTER_DB_NAME || 'klokin_master',
    user: process.env.DB_USER || 'klokin_admin',
    password: process.env.DB_PASSWORD || 'klokin_password',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  masterPool.on('error', (err) => {
    console.error('Unexpected error on master database client', err);
  });

  console.log('Master database pool initialized');
  return masterPool;
}

/**
 * Get master database pool
 */
export function getMasterPool() {
  if (!masterPool) {
    return initMasterPool();
  }
  return masterPool;
}

/**
 * Get tenant configuration from master database
 * @param {string} subdomain - Tenant subdomain
 * @returns {Promise<Object|null>} Tenant configuration
 */
export async function getTenantConfig(subdomain) {
  const pool = getMasterPool();

  try {
    const result = await pool.query(
      'SELECT * FROM tenants WHERE subdomain = $1 AND active = true',
      [subdomain]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('Error fetching tenant config:', error);
    throw error;
  }
}

/**
 * Create or get tenant database connection pool
 * @param {Object} tenantConfig - Tenant configuration
 * @returns {Pool} PostgreSQL connection pool
 */
export function getTenantPool(tenantConfig) {
  const { database_name, db_host, db_port } = tenantConfig;

  // Check if pool already exists
  if (pools.has(database_name)) {
    return pools.get(database_name);
  }

  // Create new pool with standardized credentials
  const pool = new Pool({
    host: db_host || process.env.DB_HOST || 'localhost',
    port: parseInt(db_port || process.env.DB_PORT || '5432'),
    database: database_name,
    user: process.env.DB_USER || 'klokin_admin',
    password: process.env.DB_PASSWORD || 'klokin_password',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  pool.on('error', (err) => {
    console.error(`Unexpected error on tenant database client (${database_name})`, err);
  });

  // Cache the pool
  pools.set(database_name, pool);
  console.log(`Tenant pool created for: ${database_name}`);

  return pool;
}

/**
 * Close all database connections
 */
export async function closeAllPools() {
  console.log('Closing all database pools...');

  // Close master pool
  if (masterPool) {
    await masterPool.end();
    masterPool = null;
    console.log('Master pool closed');
  }

  // Close all tenant pools
  for (const [dbName, pool] of pools.entries()) {
    await pool.end();
    console.log(`Tenant pool closed: ${dbName}`);
  }

  pools.clear();
  console.log('All database pools closed');
}

/**
 * Test database connection
 * @param {Pool} pool - Database pool to test
 * @returns {Promise<boolean>} Connection status
 */
export async function testConnection(pool) {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('Database connection successful:', result.rows[0].now);
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await closeAllPools();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closeAllPools();
  process.exit(0);
});
