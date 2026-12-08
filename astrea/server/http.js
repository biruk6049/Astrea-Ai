export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function text(value, label, max, required = true) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (required && !v) throw new HttpError(400, `${label} is required.`);
  if (v.length > max) throw new HttpError(400, `${label} is too long.`);
  return v;
}

export function oneOf(value, list, label) {
  if (!list.includes(value)) throw new HttpError(400, `Choose a valid ${label}.`);
  return value;
}

export async function readJson(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'That is too large. Files can be up to 5 MB.');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (value && typeof value === 'object') return value;
  } catch { /* reported below */ }
  throw new HttpError(400, 'Invalid request.');
}
