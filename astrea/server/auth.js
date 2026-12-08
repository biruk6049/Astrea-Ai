import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db, log, now } from './db.js';
import { HttpError, text } from './http.js';

const derive = promisify(scrypt);
const HOURS = 12;
const attempts = new Map();
const digest = (token) => createHash('sha256').update(token).digest('hex');
const tokenOf = (req) => req.headers.cookie?.match(/(?:^|; )astrea_session=([a-f0-9]{64})/)?.[1];
const publicUser = (u) => u && { id: u.id, email: u.email, name: u.name, role: u.role };

export function currentUser(req) {
  const token = tokenOf(req);
  if (!token) return null;
  return publicUser(db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').get(digest(token), Date.now())) || null;
}

export const isFirstRun = () => db.prepare('SELECT COUNT(*) n FROM users').get().n === 0;

function cookie(value, maxAge) {
  const secure = process.env.APP_ORIGIN?.startsWith('https://') ? '; Secure' : '';
  return `astrea_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token,user_id,expires) VALUES (?,?,?)').run(digest(token), userId, Date.now() + HOURS * 3600000);
  res.setHeader('Set-Cookie', cookie(token, HOURS * 3600));
}

/** 10 failed or repeated attempts per address and email in 15 minutes. */
function throttle(key) {
  const recent = (attempts.get(key) || []).filter((t) => t > Date.now() - 900000);
  if (recent.length >= 10) throw new HttpError(429, 'Too many attempts. Wait 15 minutes and try again.');
  attempts.set(key, [...recent, Date.now()]);
}

function checkPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) throw new HttpError(400, 'Password must be 8–128 characters.');
  return value;
}

const hashOf = async (password, salt) => (await derive(password, salt, 64)).toString('hex');
const matches = async (password, user) =>
  timingSafeEqual(Buffer.from(await hashOf(password, user?.salt ?? 'astrea-none'), 'hex'), Buffer.from(user?.hash ?? '00'.repeat(64), 'hex')) && Boolean(user);

export async function signUp(req, res, body) {
  const email = text(body.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email.');
  throttle(req.socket.remoteAddress + ':signup');
  const name = text(body.name, 'Name', 80);
  const salt = randomBytes(16).toString('hex');
  const hash = await hashOf(checkPassword(body.password), salt);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new HttpError(409, 'This email already has an account.');
  const role = isFirstRun() ? 'Admin' : 'Pending';
  const { lastInsertRowid } = db.prepare('INSERT INTO users (email,name,salt,hash,role,created) VALUES (?,?,?,?,?,?)').run(email, name, salt, hash, role, now());
  log({ name }, role === 'Admin' ? 'Created the first administrator account' : 'Requested access');
  startSession(res, Number(lastInsertRowid));
}

export async function signIn(req, res, body) {
  const email = String(body.email || '').trim().toLowerCase();
  const key = req.socket.remoteAddress + ':' + email;
  throttle(key);
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const password = typeof body.password === 'string' ? body.password.slice(0, 128) : '';
  if (!(await matches(password, user))) throw new HttpError(401, 'Email or password is incorrect.');
  attempts.delete(key);
  startSession(res, user.id);
}

export function signOut(req, res) {
  const token = tokenOf(req);
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(digest(token));
  res.setHeader('Set-Cookie', cookie('', 0));
}

export async function changePassword(req, res, user, body) {
  throttle(req.socket.remoteAddress + ':password:' + user.id);
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  if (!(await matches(String(body.current || ''), row))) throw new HttpError(400, 'Current password is incorrect.');
  const salt = randomBytes(16).toString('hex');
  const hash = await hashOf(checkPassword(body.next), salt);
  db.prepare('UPDATE users SET salt = ?, hash = ? WHERE id = ?').run(salt, hash, user.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  startSession(res, user.id);
}
