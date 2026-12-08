export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch('/api/' + path, method === 'GET' ? {} : {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
    });
  } catch {
    throw new Error('The Astrea server is not running.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status });
  return data;
}
