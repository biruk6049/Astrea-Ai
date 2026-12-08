import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
mkdirSync(new URL('data/', root), { recursive: true });
export const db = new DatabaseSync(fileURLToPath(new URL('data/astrea.db', root)));

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  salt TEXT NOT NULL, hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Admin','Clerk','Judge','Pending')),
  created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL,
  judge TEXT NOT NULL, parties TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
  sample INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS hearings (
  id INTEGER PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL, starts TEXT NOT NULL, minutes INTEGER NOT NULL, room TEXT NOT NULL, judge TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  name TEXT NOT NULL, type TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '',
  filename TEXT, mime TEXT, size INTEGER, content BLOB, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, user TEXT NOT NULL, action TEXT NOT NULL, case_id TEXT);
CREATE TABLE IF NOT EXISTS counters (year INTEGER PRIMARY KEY, last INTEGER NOT NULL);
`);

export const now = () => new Date().toISOString();
export const log = (user, action, caseId = null) =>
  db.prepare('INSERT INTO activity (at,user,action,case_id) VALUES (?,?,?,?)').run(now(), user.name, action, caseId);

/** Case numbers are never reused, even after a deletion. */
export function nextCaseId() {
  const year = new Date().getFullYear();
  const { last } = db.prepare('INSERT INTO counters (year,last) VALUES (?,1) ON CONFLICT(year) DO UPDATE SET last = last + 1 RETURNING last').get(year);
  return `AST-${year}-${String(last).padStart(4, '0')}`;
}

/** One-time import of logins from the earlier build. The first becomes Admin. */
export function importOldAccounts() {
  if (db.prepare('SELECT COUNT(*) n FROM users').get().n) return;
  let old;
  try { old = JSON.parse(readFileSync(new URL('accounts.local.json', root), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  Object.entries(old).forEach(([email, a], i) => {
    db.prepare('INSERT INTO users (email,name,salt,hash,role,created) VALUES (?,?,?,?,?,?)')
      .run(email, a.name, a.salt, a.hash, i === 0 ? 'Admin' : 'Pending', now());
  });
  console.log('Imported accounts from accounts.local.json');
}
