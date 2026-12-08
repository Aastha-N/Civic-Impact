const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let dbType = 'PostgreSQL';
let pgPool = null;
let sqliteDb = null;

// Initialize Database Connection
async function setupDatabase() {
  const isProduction = process.env.NODE_ENV === 'production';
  // In production, SQLite fallback is strictly forbidden so PostgreSQL failures are never masked
  const allowFallback = !isProduction && process.env.DB_ALLOW_SQLITE_FALLBACK !== 'false';

  // 1. Try PostgreSQL first
  try {
    const poolConfig = process.env.DATABASE_URL
      ? {
          connectionString: process.env.DATABASE_URL,
          ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
        }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432', 10),
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'civic_impact',
          connectionTimeoutMillis: 3500,
        };

    const testPool = new Pool(poolConfig);
    // Test connection
    const client = await testPool.connect();
    client.release();

    pgPool = testPool;
    dbType = 'PostgreSQL';
    console.log('✅ Connected to PostgreSQL database successfully!');

    // Initialize Schema on PostgreSQL
    const schemaSql = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf-8');
    await pgPool.query(schemaSql);
    await runPostgresMigrations(pgPool);
    console.log('✅ PostgreSQL schema verified/initialized.');
    return;
  } catch (err) {
    console.error(`❌ PostgreSQL connection error (${err.message}).`);
    if (err.code === 'DB_MIGRATION_FAILED') {
      throw err;
    }

    if (!allowFallback) {
      throw new Error(
        `[CRITICAL DATABASE ERROR] PostgreSQL connection failed (${err.message}). ` +
        (isProduction
          ? 'SQLite fallback is strictly disabled in production (NODE_ENV=production).'
          : 'SQLite fallback is disabled (DB_ALLOW_SQLITE_FALLBACK=false).')
      );
    }

    console.log('🔄 Engaging automatic SQLite local development database engine...');
    const Database = require('better-sqlite3');
    const dbPath = path.join(__dirname, '../database/civic_impact.sqlite');
    sqliteDb = new Database(dbPath);
    sqliteDb.pragma('journal_mode = WAL');
    sqliteDb.pragma('foreign_keys = ON');
    dbType = 'SQLite';

    // Initialize SQLite Schema
    initSqliteSchema(sqliteDb);
    console.log(`✅ SQLite fallback database initialized at: ${dbPath}`);
  }
}

// Non-destructive PostgreSQL schema additions
async function runPostgresMigrations(pool) {
  const alterStatements = [
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE complaints ADD COLUMN IF NOT EXISTS is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE waste_pickup_requests ADD COLUMN IF NOT EXISTS is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE reuse_listings ADD COLUMN IF NOT EXISTS is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE green_point_transactions ADD COLUMN IF NOT EXISTS is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE recycling_centres ADD COLUMN IF NOT EXISTS source_reference TEXT;`,
    `ALTER TABLE recycling_centres ADD COLUMN IF NOT EXISTS official_website TEXT;`,
    `ALTER TABLE recycling_centres ADD COLUMN IF NOT EXISTS verification_status VARCHAR(50) DEFAULT 'Requires Confirmation';`,
    `ALTER TABLE educational_content ADD COLUMN IF NOT EXISTS image_url TEXT;`,
    `ALTER TABLE educational_content ADD COLUMN IF NOT EXISTS tips TEXT;`
  ];

  for (const sql of alterStatements) {
    try {
      await pool.query(sql);
    } catch (error) {
      const migrationError = new Error(
        `[DATABASE MIGRATION FAILED] ${error.message}`
      );
      migrationError.code = 'DB_MIGRATION_FAILED';
      throw migrationError;
    }
  }

  console.log('PostgreSQL migrations completed successfully.');
}

// SQLite Schema initialization helper
function initSqliteSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      address TEXT NOT NULL,
      role TEXT DEFAULT 'citizen' CHECK (role IN ('citizen', 'service_team', 'admin')),
      green_points INTEGER DEFAULT 0,
      avatar_url TEXT,
      is_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id TEXT UNIQUE NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN (
        'Garbage/Waste', 'Pothole/Road', 'Streetlight', 'Water Leakage',
        'Drainage', 'Public Toilet', 'Illegal Dumping', 'Other'
      )),
      photo_url TEXT,
      location_lat REAL,
      location_lng REAL,
      address TEXT NOT NULL,
      priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
      priority_reason TEXT,
      status TEXT DEFAULT 'Submitted' CHECK (status IN (
        'Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed'
      )),
      assigned_to_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      resolution_notes TEXT,
      resolution_photo_url TEXT,
      is_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS complaint_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status_from TEXT,
      status_to TEXT NOT NULL,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS waste_pickup_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pickup_id TEXT UNIQUE NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      waste_type TEXT NOT NULL CHECK (waste_type IN (
        'Wet Waste', 'Dry Waste', 'Plastic', 'Paper', 'Glass', 'Metal', 'E-waste', 'Other'
      )),
      description TEXT NOT NULL,
      quantity TEXT NOT NULL,
      pickup_address TEXT NOT NULL,
      location_lat REAL,
      location_lng REAL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL,
      photo_url TEXT,
      instructions TEXT,
      status TEXT DEFAULT 'Requested' CHECK (status IN (
        'Requested', 'Scheduled', 'Assigned', 'Picked Up', 'Completed'
      )),
      scheduled_date TEXT,
      scheduled_time TEXT,
      assigned_to_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      notes TEXT,
      is_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS recycling_centres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      location_lat REAL,
      location_lng REAL,
      accepted_materials TEXT NOT NULL,
      contact_phone TEXT,
      contact_email TEXT,
      opening_hours TEXT,
      description TEXT,
      source_reference TEXT,
      verification_status TEXT DEFAULT 'Requires Confirmation',
      is_sample INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS educational_content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      examples TEXT NOT NULL,
      disposal_action TEXT NOT NULL,
      tips TEXT,
      icon TEXT,
      image_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reuse_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      listing_type TEXT NOT NULL CHECK (listing_type IN ('Donate', 'Give Away', 'Reuse')),
      condition TEXT NOT NULL CHECK (condition IN ('Like New', 'Gently Used', 'Functional', 'Needs Minor Repair')),
      photo_url TEXT,
      location_address TEXT NOT NULL,
      availability_status TEXT DEFAULT 'Available' CHECK (availability_status IN ('Available', 'Requested', 'Completed', 'Cancelled')),
      is_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS item_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER REFERENCES reuse_listings(id) ON DELETE CASCADE,
      requester_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      message TEXT,
      status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
      response_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS green_point_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      points INTEGER NOT NULL,
      activity_type TEXT NOT NULL,
      description TEXT NOT NULL,
      reference_id TEXT,
      is_demo INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT DEFAULT 'general',
      reference_id TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Non-destructive column migrations for existing SQLite databases
  const sqliteAlterStatements = [
    `ALTER TABLE users ADD COLUMN is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE complaints ADD COLUMN is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE waste_pickup_requests ADD COLUMN is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE reuse_listings ADD COLUMN is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE green_point_transactions ADD COLUMN is_demo INTEGER DEFAULT 0;`,
    `ALTER TABLE recycling_centres ADD COLUMN source_reference TEXT;`,
    `ALTER TABLE recycling_centres ADD COLUMN official_website TEXT;`,
    `ALTER TABLE recycling_centres ADD COLUMN verification_status TEXT DEFAULT 'Requires Confirmation';`,
    `ALTER TABLE educational_content ADD COLUMN image_url TEXT;`,
    `ALTER TABLE educational_content ADD COLUMN tips TEXT;`
  ];

  for (const sql of sqliteAlterStatements) {
    try {
      db.exec(sql);
    } catch (e) {
      // Column already exists
    }
  }
}

// Unified Query Interface
async function query(text, params = []) {
  if (dbType === 'PostgreSQL' && pgPool) {
    return await pgPool.query(text, params);
  }

  if (dbType === 'SQLite' && sqliteDb) {
    // Expand $1, $2, ... positional parameters into ordered ? placeholders for SQLite
    const sqliteParams = [];
    const translatedText = text.replace(/\$(\d+)/g, (_, numStr) => {
      const idx = parseInt(numStr, 10) - 1;
      sqliteParams.push(params[idx]);
      return '?';
    });
    const isSelect = /^\s*(SELECT|PRAGMA)/i.test(translatedText);
    const hasReturning = /RETURNING\s+/i.test(translatedText);

    if (isSelect) {
      const stmt = sqliteDb.prepare(translatedText);
      const rows = stmt.all(...sqliteParams);
      return { rows, rowCount: rows.length };
    }

    // Insert / Update / Delete with RETURNING
    if (hasReturning) {
      // Clean query and execute with returning simulation or native returning if supported
      try {
        const stmt = sqliteDb.prepare(translatedText);
        const rows = stmt.all ? stmt.all(...sqliteParams) : [];
        return { rows, rowCount: rows.length };
      } catch (e) {
        // Fallback if returning fails
        const cleanedText = translatedText.replace(/RETURNING\s+.*$/i, '').trim();
        const stmt = sqliteDb.prepare(cleanedText);
        const info = stmt.run(...sqliteParams);
        return {
          rows: [{ id: info.lastInsertRowid }],
          rowCount: info.changes,
          lastInsertRowid: info.lastInsertRowid
        };
      }
    }

    const stmt = sqliteDb.prepare(translatedText);
    const info = stmt.run(...sqliteParams);
    return {
      rows: [],
      rowCount: info.changes,
      lastInsertRowid: info.lastInsertRowid
    };
  }

  throw new Error('Database not initialized. Please call setupDatabase() first.');
}

function getDbType() {
  return dbType;
}

module.exports = {
  setupDatabase,
  query,
  getDbType
};
