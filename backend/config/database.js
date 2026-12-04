const Database = require('better-sqlite3');
const { dbPath } = require('./paths');

const db = new Database(dbPath, { fileMustExist: true });

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');

module.exports = db;
