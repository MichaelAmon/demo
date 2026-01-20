// Data Access Layer - All database queries for tenant operations
// This module provides all SQL queries needed for the application

/**
 * STAFF QUERIES
 */

/**
 * Get staff member by user ID
 * @param {Pool} db - Database connection pool
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} Staff member or null
 */
export async function getStaffByUserId(db, userId) {
  const query = `
    SELECT id, user_id, name, department, active, allowed_locations
    FROM staff
    WHERE user_id = $1
  `;

  const result = await db.query(query, [userId]);
  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Get all active staff
 * @param {Pool} db - Database connection pool
 * @returns {Promise<Array>} Array of staff members
 */
export async function getAllActiveStaff(db) {
  const query = `
    SELECT id, user_id, name, department, active, allowed_locations
    FROM staff
    WHERE active = true
    ORDER BY name
  `;

  const result = await db.query(query);
  return result.rows;
}

/**
 * Get all staff (active and inactive)
 * @param {Pool} db - Database connection pool
 * @returns {Promise<Array>} Array of staff members
 */
export async function getAllStaff(db) {
  const query = `
    SELECT id, user_id, name, department, active, allowed_locations
    FROM staff
    ORDER BY name
  `;

  const result = await db.query(query);
  return result.rows;
}

/**
 * Create new staff member
 * @param {Pool} db - Database connection pool
 * @param {Object} staffData - Staff data
 * @returns {Promise<Object>} Created staff member
 */
export async function createStaff(db, staffData) {
  const { userId, name, department, active = true, allowedLocations = [] } = staffData;

  const query = `
    INSERT INTO staff (user_id, name, department, active, allowed_locations)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

  const result = await db.query(query, [userId, name, department, active, allowedLocations]);
  return result.rows[0];
}

/**
 * LOCATION QUERIES
 */

/**
 * Get all active locations
 * @param {Pool} db - Database connection pool
 * @returns {Promise<Array>} Array of locations
 */
export async function getAllLocations(db) {
  const query = `
    SELECT id, name, latitude, longitude, radius_meters, active
    FROM locations
    WHERE active = true
    ORDER BY name
  `;

  const result = await db.query(query);
  return result.rows;
}

/**
 * Create new location
 * @param {Pool} db - Database connection pool
 * @param {Object} locationData - Location data
 * @returns {Promise<Object>} Created location
 */
export async function createLocation(db, locationData) {
  const { name, latitude, longitude, radiusMeters = 150 } = locationData;

  const query = `
    INSERT INTO locations (name, latitude, longitude, radius_meters)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;

  const result = await db.query(query, [name, latitude, longitude, radiusMeters]);
  return result.rows[0];
}

/**
 * ADMIN QUERIES
 */

/**
 * Get admin user by email
 * @param {Pool} db - Database connection pool
 * @param {string} email - Admin email
 * @returns {Promise<Object|null>} Admin user or null
 */
export async function getAdminByEmail(db, email) {
  const query = `
    SELECT id, email, password_hash, name, active, last_login
    FROM admin_users
    WHERE email = $1 AND active = true
  `;

  const result = await db.query(query, [email]);
  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Create new admin user
 * @param {Pool} db - Database connection pool
 * @param {Object} adminData - Admin data
 * @returns {Promise<Object>} Created admin user
 */
export async function createAdmin(db, adminData) {
  const { email, passwordHash, name } = adminData;

  const query = `
    INSERT INTO admin_users (email, password_hash, name)
    VALUES ($1, $2, $3)
    RETURNING id, email, name, active, created_at
  `;

  const result = await db.query(query, [email, passwordHash, name]);
  return result.rows[0];
}

/**
 * Update admin last login
 * @param {Pool} db - Database connection pool
 * @param {number} adminId - Admin ID
 */
export async function updateAdminLastLogin(db, adminId) {
  const query = `
    UPDATE admin_users
    SET last_login = CURRENT_TIMESTAMP
    WHERE id = $1
  `;

  await db.query(query, [adminId]);
}

/**
 * ATTENDANCE QUERIES
 */

/**
 * Get attendance record for a specific date and staff member
 * @param {Pool} db - Database connection pool
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {number} staffId - Staff ID
 * @returns {Promise<Object|null>} Attendance record or null
 */
export async function getAttendanceByDateAndStaff(db, date, staffId) {
  const query = `
    SELECT *
    FROM attendance
    WHERE date = $1 AND staff_id = $2
  `;

  const result = await db.query(query, [date, staffId]);
  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Get attendance record by date and name (for compatibility)
 * @param {Pool} db - Database connection pool
 * @param {string} date - Date in YYYY-MM-DD format
 * @param {string} name - Staff name
 * @returns {Promise<Object|null>} Attendance record or null
 */
export async function getAttendanceByDateAndName(db, date, name) {
  const query = `
    SELECT *
    FROM attendance
    WHERE date = $1 AND name = $2
  `;

  const result = await db.query(query, [date, name]);
  return result.rows.length > 0 ? result.rows[0] : null;
}

/**
 * Create attendance record (clock in)
 * @param {Pool} db - Database connection pool
 * @param {Object} attendanceData - Attendance data
 * @returns {Promise<Object>} Created attendance record
 */
export async function createAttendance(db, attendanceData) {
  const {
    date,
    staffId,
    userId,
    name,
    department,
    timeIn,
    clockInLocation,
    clockInLatitude,
    clockInLongitude
  } = attendanceData;

  const query = `
    INSERT INTO attendance (
      date, staff_id, user_id, name, department,
      time_in, clock_in_location, clock_in_latitude, clock_in_longitude
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;

  const result = await db.query(query, [
    date, staffId, userId, name, department,
    timeIn, clockInLocation, clockInLatitude, clockInLongitude
  ]);

  return result.rows[0];
}

/**
 * Update attendance record (clock out)
 * @param {Pool} db - Database connection pool
 * @param {number} attendanceId - Attendance record ID
 * @param {Object} clockOutData - Clock out data
 * @returns {Promise<Object>} Updated attendance record
 */
export async function updateAttendanceClockOut(db, attendanceId, clockOutData) {
  const { timeOut, clockOutLocation, clockOutLatitude, clockOutLongitude } = clockOutData;

  const query = `
    UPDATE attendance
    SET time_out = $1,
        clock_out_location = $2,
        clock_out_latitude = $3,
        clock_out_longitude = $4
    WHERE id = $5
    RETURNING *
  `;

  const result = await db.query(query, [
    timeOut, clockOutLocation, clockOutLatitude, clockOutLongitude, attendanceId
  ]);

  return result.rows[0];
}

/**
 * Get all attendance records for a specific date
 * @param {Pool} db - Database connection pool
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Promise<Array>} Array of attendance records
 */
export async function getAttendanceByDate(db, date) {
  const query = `
    SELECT *
    FROM attendance
    WHERE date = $1
    ORDER BY time_in
  `;

  const result = await db.query(query, [date]);
  return result.rows;
}

/**
 * Get attendance statistics for a date range
 * @param {Pool} db - Database connection pool
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Promise<Array>} Array of attendance records
 */
export async function getAttendanceByDateRange(db, startDate, endDate) {
  const query = `
    SELECT *
    FROM attendance
    WHERE date BETWEEN $1 AND $2
    ORDER BY date, time_in
  `;

  const result = await db.query(query, [startDate, endDate]);
  return result.rows;
}

/**
 * Get attendance count by date (for trend analysis)
 * @param {Pool} db - Database connection pool
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Promise<Array>} Array of {date, count} objects
 */
export async function getAttendanceCountByDateRange(db, startDate, endDate) {
  const query = `
    SELECT date, COUNT(*) as count
    FROM attendance
    WHERE date BETWEEN $1 AND $2 AND time_in IS NOT NULL
    GROUP BY date
    ORDER BY date
  `;

  const result = await db.query(query, [startDate, endDate]);
  return result.rows;
}

/**
 * Get location summary (staff assigned and clocked in per location)
 * @param {Pool} db - Database connection pool
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Promise<Object>} Location summary object
 */
export async function getLocationSummary(db, date) {
  // Get all locations
  const locations = await getAllLocations(db);
  const summary = {};

  for (const location of locations) {
    // Count staff assigned to this location
    const assignedQuery = `
      SELECT COUNT(*) as count
      FROM staff
      WHERE active = true AND $1 = ANY(allowed_locations)
    `;
    const assignedResult = await db.query(assignedQuery, [location.name]);

    // Count clock-ins at this location today
    const clockedInQuery = `
      SELECT COUNT(*) as count
      FROM attendance
      WHERE date = $1 AND clock_in_location = $2 AND time_in IS NOT NULL
    `;
    const clockedInResult = await db.query(clockedInQuery, [date, location.name]);

    // Count clock-outs at this location today
    const clockedOutQuery = `
      SELECT COUNT(*) as count
      FROM attendance
      WHERE date = $1 AND clock_in_location = $2 AND time_out IS NOT NULL
    `;
    const clockedOutResult = await db.query(clockedOutQuery, [date, location.name]);

    summary[location.name] = {
      assigned: parseInt(assignedResult.rows[0].count),
      clockedIn: parseInt(clockedInResult.rows[0].count),
      clockedOut: parseInt(clockedOutResult.rows[0].count)
    };
  }

  return summary;
}
