const path = require('path');
const fs = require('fs');

const databaseDir = process.env.DATABASE_DIR
  ? path.resolve(process.env.DATABASE_DIR)
  : path.join(__dirname, '../database');

fs.mkdirSync(databaseDir, { recursive: true });

const dbPath = path.join(databaseDir, 'store.db');
const sessionDbPath = path.join(databaseDir, 'sessions.db');

module.exports = {
  databaseDir,
  dbPath,
  sessionDbPath,
};
