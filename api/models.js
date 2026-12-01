export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  let b;
  try { b = await req.json(); } catch { return new Response('JSON tidak valid', { status: 400 }); }
  const { type, baseUrl, key } = b;

  let u;
  try { u = new URL(baseUrl); } catch { return new Response('Base URL tidak valid', { status: 400 }); }
  const h = u.hostname;
  if (
    u.protocol !== 'https:' ||
    /^(localhost|127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(h) ||
    h.endsWith('.internal') || h.endsWith('.local')
  ) return new Response('Base URL ditolak', { status: 400 });

  const base = baseUrl.trim().replace(/\/+$/, '');
  const headers = {};
  let url;
  if (type === 'anthropic') {
    url = base + '/v1/models?limit=1000';
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    url = base + '/models';
    headers['Authorization'] = 'Bearer ' + key;
  }

  try {
    const up = await fetch(url, { headers });
    return new Response(await up.text(), {
      status: up.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return new Response('Gagal menghubungi provider: ' + e.message, { status: 502 });
  }
}
