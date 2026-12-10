import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, importOldAccounts } from './server/db.js';
import * as auth from './server/auth.js';
import * as records from './server/records.js';
import { assistant } from './server/assistant.js';
import { HttpError, readJson } from './server/http.js';

importOldAccounts();

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

function checkOrigin(req) {
  const { origin, host: requestHost = '' } = req.headers;
  const appOrigin = process.env.APP_ORIGIN?.replace(/\/$/, '');
  const allowed = appOrigin
    ? origin === appOrigin
    : origin === 'http://' + requestHost && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(requestHost);
  if (!allowed || !req.headers['content-type']?.startsWith('application/json')) throw new HttpError(403, 'Request blocked.');
}

async function api(req, res, parts) {
  const [name, id, extra] = parts;
  if (req.method === 'GET' && name === 'session') return { user: auth.currentUser(req), firstRun: auth.isFirstRun() };

  if (req.method === 'GET') {
    const user = auth.currentUser(req);
    if (!user) throw new HttpError(401, 'Please sign in.');
    if (user.role === 'Pending') throw new HttpError(403, 'Your account is waiting for approval.');
    if (name === 'data') return records.snapshot(user);
    if (name === 'documents' && extra === 'file') {
      const doc = db.prepare('SELECT filename,content FROM documents WHERE id = ?').get(Number(id));
      if (!doc?.content) throw new HttpError(404, 'No file for this record.');
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(doc.filename)}` });
      res.end(Buffer.from(doc.content));
      return null;
    }
    throw new HttpError(404, 'Not found.');
  }

  checkOrigin(req);
  const signedIn = auth.currentUser(req);
  const limit = name === 'documents' && signedIn ? 7_200_000 : 40_000;
  const body = await readJson(req, limit);

  if (name === 'signup') { await auth.signUp(req, res, body); return {}; }
  if (name === 'signin') { await auth.signIn(req, res, body); return {}; }
  if (name === 'signout') { auth.signOut(req, res); return {}; }

  const user = auth.currentUser(req);
  if (!user) throw new HttpError(401, 'Please sign in.');
  if (name === 'password') { await auth.changePassword(req, res, user, body); return {}; }
  if (user.role === 'Pending') throw new HttpError(403, 'Your account is waiting for approval.');
  if (name === 'assistant') return assistant(user, body);
  if (['cases', 'hearings', 'documents', 'users', 'samples'].includes(name)) return records[name](req.method, id, user, body);
  throw new HttpError(404, 'Not found.');
}

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const send = (status, value) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(value));
  };
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      const result = await api(req, res, url.pathname.slice(5).split('/').map(decodeURIComponent));
      if (result !== null) send(200, result);
      return;
    }
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root)) throw new HttpError(404, 'Not found.');
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(bytes);
  } catch (error) {
    if (error instanceof HttpError) return send(error.status, { error: error.message });
    if (error.code === 'ENOENT' || error.code === 'EISDIR') return send(404, { error: 'Not found.' });
    console.error(error);
    send(500, { error: 'Something went wrong on the server.' });
  }
}).listen(port, host, () => console.log(`Astrea is ready at http://localhost:${port}`));
