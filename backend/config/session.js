const session = require('express-session');
const Database = require('better-sqlite3');
const SqliteStore = require('better-sqlite3-session-store')(session);
const { sessionDbPath } = require('./paths');

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
  throw new Error('SESSION_SECRET is not configured.');
}

const sessionMiddleware = session({
  store: new SqliteStore({
    client: new Database(sessionDbPath),
    expired: {
      clear: true,
      intervalMs: 15 * 60 * 1000,
    },
  }),
  name: 'store.sid',
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  },
});

module.exports = sessionMiddleware;
