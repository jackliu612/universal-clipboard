const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Resolve paths relative to the project root
const configuredPath =
    process.env.DATABASE_PATH || './data/site.db';

const dbPath = path.resolve(process.cwd(), configuredPath);

// Ensure the database directory exists
fs.mkdirSync(path.dirname(dbPath), {
    recursive: true
});

// Open database
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
    CREATE TABLE IF NOT EXISTS clipboard (
        id TEXT PRIMARY KEY,
        content_type TEXT NOT NULL,
        content_text TEXT,
        content_blob BLOB,
        mime_type TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

console.log(`SQLite connected: ${dbPath}`);

module.exports = db;