export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch('/api/' + path, method === 'GET' ? {} : {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
    });
  } catch {
    throw new Error('The Astrea server is not running.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fallback = response.status >= 500
      ? 'The Astrea server is not running. Start it with "npm start" inside astrea/.'
      : response.status === 404 || response.status === 405
        ? 'API unavailable here. Astrea requires its Node.js server ("npm start" inside astrea/).'
        : 'Request failed.';
    throw Object.assign(new Error(data?.error || fallback), { status: response.status });
  }
  return data ?? {};
}
