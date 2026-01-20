// index.js — Klokin Attendance System Server (PostgreSQL Version)
import express from "express";
import fetch from "node-fetch";
import dotenv from "dotenv";
import path from "path";
import cors from "cors";
import { fileURLToPath } from "url";

// Database imports
import { initMasterPool, testConnection } from "./db/connection.js";
import { tenantMiddleware, optionalTenantMiddleware } from "./middleware/tenant.js";
import * as queries from "./db/queries.js";
import { verifyPassword } from "./utils/auth.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "12mb" }));
app.use(cors({
  origin: [
    "http://localhost:3000",
    /\.klokin\.app$/  // Allow all klokin.app subdomains
  ],
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));

// Fix __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Environment variables
const {
  COMPREFACE_API_KEY,
  COMPREFACE_URL,
  PORT
} = process.env;

if (!COMPREFACE_API_KEY || !COMPREFACE_URL || !PORT) {
  console.error("Missing required environment variables:", {
    COMPREFACE_API_KEY, COMPREFACE_URL, PORT
  });
  process.exit(1);
}

// Initialize master database pool
initMasterPool();

// Utility functions
function toRad(v) { return v * Math.PI / 180; }

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// ----------------- API: Health -----------------
app.get("/api/health", optionalTenantMiddleware, async (req, res) => {
  try {
    if (req.tenant) {
      const isConnected = await testConnection(req.tenant.db);
      res.json({
        success: true,
        message: "PostgreSQL connected successfully!",
        tenant: req.tenant.subdomain,
        database: req.tenant.config.database_name,
        connected: isConnected
      });
    } else {
      res.json({
        success: true,
        message: "Server is running (no tenant specified)"
      });
    }
  } catch (err) {
    console.error("Health check error:", err);
    res.json({ success: false, error: err.message });
  }
});

// ----------------- API: Locations -----------------
app.get("/api/locations", tenantMiddleware, async (req, res) => {
  try {
    const locations = await queries.getAllLocations(req.tenant.db);

    const formattedLocations = locations.map(loc => ({
      name: loc.name,
      lat: parseFloat(loc.latitude),
      long: parseFloat(loc.longitude),
      radiusMeters: loc.radius_meters
    }));

    console.log("Locations fetched:", formattedLocations.length, "records");
    res.json({ success: true, locations: formattedLocations });
  } catch (err) {
    console.error("GET /api/locations error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------- API: Admin Login -----------------
app.post("/api/admin-login", tenantMiddleware, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const admin = await queries.getAdminByEmail(req.tenant.db, email);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isValidPassword = await verifyPassword(password, admin.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Update last login
    await queries.updateAdminLastLogin(req.tenant.db, admin.id);

    res.json({
      success: true,
      message: "Login successful",
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name
      }
    });
  } catch (err) {
    console.error("POST /api/admin-login error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ----------------- API: Staff by UserID -----------------
app.post("/api/staff-by-id", tenantMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "UserID required"
      });
    }

    const staff = await queries.getStaffByUserId(req.tenant.db, userId.toString().trim());

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      staff: {
        name: staff.name,
        active: staff.active ? "Yes" : "No",
        allowedLocations: staff.allowed_locations || []
      }
    });
  } catch (err) {
    console.error("POST /api/staff-by-id error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------- Proxy: CompreFace -----------------
app.post("/api/proxy/face-recognition", async (req, res) => {
  try {
    const payload = req.body || {};
    const url = `${COMPREFACE_URL.replace(/\/$/, "")}/api/v1/recognition/recognize?limit=5`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "x-api-key": COMPREFACE_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    return res.json(data);
  } catch (err) {
    console.error("POST /api/proxy/face-recognition error:", err);
    res.status(500).json({
      success: false,
      error: "CompreFace proxy error",
      details: err.message
    });
  }
});

// ----------------- Attendance Logging -----------------
app.post("/api/attendance/web", tenantMiddleware, async (req, res) => {
  try {
    const { action, subjectName, userId, latitude, longitude, timestamp } = req.body;

    if (!action || !subjectName || !userId || isNaN(Number(latitude)) || isNaN(Number(longitude)) || !timestamp) {
      return res.status(400).json({
        success: false,
        message: "Missing or invalid input."
      });
    }

    const userIdStr = userId.toString().trim();

    // Get staff member
    const staffMember = await queries.getStaffByUserId(req.tenant.db, userIdStr);

    if (!staffMember) {
      return res.status(403).json({
        success: false,
        message: "Invalid UserID or staff not found."
      });
    }

    // Check if staff is active
    if (!staffMember.active) {
      return res.status(403).json({
        success: false,
        message: "Staff member is inactive."
      });
    }

    // Check if name matches
    if (staffMember.name.trim() !== subjectName.trim()) {
      return res.status(403).json({
        success: false,
        message: "Name does not match UserID."
      });
    }

    // Get allowed locations (case-insensitive)
    const allowedLocations = (staffMember.allowed_locations || []).map(loc => loc.toLowerCase());

    // Get all office locations
    const officeLocations = await queries.getAllLocations(req.tenant.db);

    // Find closest office within radius
    let officeName = null;
    let minDist = Infinity;

    for (const office of officeLocations) {
      const distKm = getDistanceKm(
        Number(latitude),
        Number(longitude),
        parseFloat(office.latitude),
        parseFloat(office.longitude)
      );

      console.log(`Distance to ${office.name}: ${distKm.toFixed(4)} km (radius: ${office.radius_meters / 1000} km)`);

      if (distKm <= (office.radius_meters / 1000) && distKm < minDist) {
        minDist = distKm;
        officeName = office.name;
      }
    }

    if (!officeName) {
      console.log("No office found within radius for coordinates:", { latitude, longitude });
      return res.status(403).json({
        success: false,
        message: "Not inside any registered office location."
      });
    }

    console.log(`Detected closest office: ${officeName} at distance ${minDist.toFixed(4)} km`);

    // Check if location is allowed (case-insensitive)
    if (!allowedLocations.includes(officeName.toLowerCase())) {
      return res.status(403).json({
        success: false,
        message: `Unapproved Location – you are not allowed at "${officeName}".`
      });
    }

    const dt = new Date(timestamp);
    const dateStr = dt.toISOString().split("T")[0];
    const timeStr = dt.toTimeString().split(" ")[0].slice(0, 8);

    // Check for existing attendance record
    const existing = await queries.getAttendanceByDateAndName(req.tenant.db, dateStr, subjectName.trim());

    if (action === "clock in") {
      if (existing && existing.time_in) {
        return res.json({
          success: false,
          message: `Dear ${subjectName}, you have already clocked in today.`
        });
      }

      // Create new attendance record
      await queries.createAttendance(req.tenant.db, {
        date: dateStr,
        staffId: staffMember.id,
        userId: userIdStr,
        name: subjectName,
        department: staffMember.department,
        timeIn: timeStr,
        clockInLocation: officeName,
        clockInLatitude: latitude,
        clockInLongitude: longitude
      });

      return res.json({
        success: true,
        message: `Dear ${subjectName}, clock-in recorded at ${timeStr} (${officeName}).`
      });
    }

    if (action === "clock out") {
      if (!existing) {
        return res.json({
          success: false,
          message: `Dear ${subjectName}, no clock-in found for today.`
        });
      }

      if (existing.time_out) {
        return res.json({
          success: false,
          message: `Dear ${subjectName}, you have already clocked out today.`
        });
      }

      // Update attendance record with clock out
      await queries.updateAttendanceClockOut(req.tenant.db, existing.id, {
        timeOut: timeStr,
        clockOutLocation: officeName,
        clockOutLatitude: latitude,
        clockOutLongitude: longitude
      });

      return res.json({
        success: true,
        message: `Dear ${subjectName}, clock-out recorded at ${timeStr} (${officeName}).`
      });
    }

    return res.status(400).json({
      success: false,
      message: "Unknown action."
    });
  } catch (err) {
    console.error("POST /api/attendance/web error:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
});

// ----------------- API: Staff -----------------
app.get("/api/staff", tenantMiddleware, async (req, res) => {
  try {
    const allStaff = await queries.getAllStaff(req.tenant.db);
    const activeStaff = allStaff.filter(s => s.active);

    res.json({
      success: true,
      totalStaff: allStaff.length,
      staffCount: activeStaff.length,
      staff: activeStaff.map(s => ({
        name: s.name,
        userId: s.user_id,
        department: s.department,
        active: true
      }))
    });
  } catch (err) {
    console.error("GET /api/staff error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------- API: Stats -----------------
app.get("/api/stats", tenantMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    const requestedDate = req.query.date || yesterdayStr;

    // Get staff counts
    const allStaff = await queries.getAllStaff(req.tenant.db);
    const activeStaff = allStaff.filter(s => s.active);
    const totalStaff = allStaff.length;
    const activeCount = activeStaff.length;

    // Get attendance for requested date
    const attendanceRecords = await queries.getAttendanceByDate(req.tenant.db, requestedDate);

    // Calculate stats
    const clockInsToday = attendanceRecords.filter(r => r.time_in).length;
    const clockOutsToday = attendanceRecords.filter(r => r.time_out).length;
    const presentToday = clockInsToday;
    const absentToday = activeCount > 0 ? Math.max(0, activeCount - presentToday) : 0;
    const percentClockedIn = activeCount > 0 ? Math.round((presentToday / activeCount) * 100) : 0;
    const percentClockedOut = presentToday > 0 ? Math.round((clockOutsToday / presentToday) * 100) : 0;

    // Format staff attendance
    const staffAttendance = attendanceRecords.map(r => ({
      userId: r.user_id || "",
      name: r.name || "",
      department: r.department || "",
      timeIn: r.time_in || "",
      timeOut: r.time_out || "",
      clockInLocation: r.clock_in_location || "Unknown",
      clockOutLocation: r.clock_out_location || "Unknown"
    }));

    // Get trend data (last 7 days)
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const dayRecords = await queries.getAttendanceByDate(req.tenant.db, dateStr);
      const count = dayRecords.filter(r => r.time_in).length;

      trend.push({
        date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        present: count
      });
    }

    // Calculate week and month stats
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const weekRecords = await queries.getAttendanceByDateRange(
      req.tenant.db,
      startOfWeek.toISOString().split("T")[0],
      yesterday.toISOString().split("T")[0]
    );

    const monthRecords = await queries.getAttendanceByDateRange(
      req.tenant.db,
      startOfMonth.toISOString().split("T")[0],
      yesterday.toISOString().split("T")[0]
    );

    const clockIns = {
      today: clockInsToday,
      week: weekRecords.filter(r => r.time_in).length,
      month: monthRecords.filter(r => r.time_in).length
    };

    const clockOuts = {
      today: clockOutsToday,
      week: weekRecords.filter(r => r.time_out).length,
      month: monthRecords.filter(r => r.time_out).length
    };

    res.json({
      success: true,
      totalStaff,
      activeStaff: activeCount,
      clockIns,
      clockOuts,
      presentToday,
      absentToday,
      percentClockedIn,
      percentClockedOut,
      trend,
      staffAttendance,
      selectedDate: requestedDate
    });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------- API: Location Summary -----------------
app.get("/api/location-summary", tenantMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const summary = await queries.getLocationSummary(req.tenant.db, todayStr);

    console.log("Location summary fetched:", Object.keys(summary).length, "locations");
    res.json({ success: true, summary });
  } catch (err) {
    console.error("GET /api/location-summary error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ----------------- Static Frontend -----------------
app.use(express.static(__dirname));
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/dev", (req, res) => res.sendFile(path.join(__dirname, "developer.html")));
app.get("/stats", (req, res) => res.sendFile(path.join(__dirname, "stats.html")));

// ----------------- Start Server -----------------
const listenPort = Number(PORT) || 3000;
app.listen(listenPort, () =>
  console.log(`Klokin Attendance API running on port ${listenPort}`)
);
