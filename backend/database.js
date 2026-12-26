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
    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
`);

console.log(`SQLite connected: ${dbPath}`);

module.exports = db;