require('dotenv').config();

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { dbPath } = require('../config/paths');

const schemaPath = path.join(__dirname, 'schema.sql');
const db = new Database(dbPath);

try {
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  const schema = fs.readFileSync(schemaPath, 'utf8');

  const initializeDatabase = db.transaction(() => {
    db.exec(schema);
  });

  initializeDatabase();

  console.log('Database initialized successfully.');
} catch (error) {
  console.error('Database initialization failed:', error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
