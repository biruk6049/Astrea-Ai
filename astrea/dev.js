import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

function readEnvPort() {
  if (!existsSync('.env')) return 3000;
  const match = readFileSync('.env', 'utf8').match(/^PORT\s*=\s*(\d+)/m);
  return Number(process.env.PORT || match?.[1] || 3000);
}

async function isUp(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(500) });
    return res.ok;
  } catch {
    return false;
  }
}

const port = readEnvPort();
const healthUrl = `http://127.0.0.1:${port}/api/session`;
const children = [];

if (!(await isUp(healthUrl))) {
  const apiServer = spawn(process.execPath, ['--env-file-if-exists=.env', 'server.js'], { stdio: 'inherit' });
  children.push(apiServer);
  for (let i = 0; i < 25; i++) {
    if (await isUp(healthUrl)) break;
    await new Promise((r) => setTimeout(r, 200));
  }
}

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' });
children.push(vite);

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

for (const child of children) {
  child.on('exit', (code) => shutdown(code ?? 0));
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
