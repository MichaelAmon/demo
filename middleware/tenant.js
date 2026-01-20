// Tenant identification middleware
import { getTenantConfig, getTenantPool } from '../db/connection.js';

/**
 * Extract subdomain from request
 * @param {string} hostname - Request hostname
 * @returns {string|null} Subdomain or null
 */
function extractSubdomain(hostname) {
    // Remove port if present
    const host = hostname.split(':')[0];

    // Split by dots
    const parts = host.split('.');

    // For localhost or IP addresses, return null (use default tenant)
    if (host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
        return process.env.DEFAULT_TENANT || 'client';
    }

    // For subdomain.klokin.app format
    if (parts.length >= 3) {
        return parts[0]; // Return first part as subdomain
    }

    // For custom domains or single-level domains
    return process.env.DEFAULT_TENANT || null;
}

/**
 * Tenant middleware - identifies tenant and attaches database connection
 */
export async function tenantMiddleware(req, res, next) {
    try {
        const subdomain = extractSubdomain(req.hostname);

        if (!subdomain) {
            return res.status(400).json({
                success: false,
                error: 'Unable to identify tenant from hostname'
            });
        }

        // Get tenant configuration
        const tenantConfig = await getTenantConfig(subdomain);

        if (!tenantConfig) {
            console.error(`Tenant not found for subdomain: ${subdomain}`);
            return res.status(404).json({
                success: false,
                error: 'Institution not found. Please check your URL.'
            });
        }

        // Get tenant database pool
        const tenantPool = getTenantPool(tenantConfig);

        // Attach to request object
        req.tenant = {
            subdomain,
            config: tenantConfig,
            db: tenantPool
        };

        next();
    } catch (error) {
        console.error('Tenant middleware error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to initialize database connection'
        });
    }
}

/**
 * Optional middleware - allows requests without tenant (for health checks, etc.)
 */
export async function optionalTenantMiddleware(req, res, next) {
    try {
        const subdomain = extractSubdomain(req.hostname);

        if (subdomain) {
            const tenantConfig = await getTenantConfig(subdomain);

            if (tenantConfig) {
                const tenantPool = getTenantPool(tenantConfig);
                req.tenant = {
                    subdomain,
                    config: tenantConfig,
                    db: tenantPool
                };
            }
        }

        next();
    } catch (error) {
        console.error('Optional tenant middleware error:', error);
        next(); // Continue even if tenant identification fails
    }
}
