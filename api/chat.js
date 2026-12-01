export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  let b;
  try { b = await req.json(); } catch { return new Response('JSON tidak valid', { status: 400 }); }
  const { type, baseUrl, key, model, messages, system } = b;

  let u;
  try { u = new URL(baseUrl); } catch { return new Response('Base URL tidak valid', { status: 400 }); }
  const h = u.hostname;
  if (
    u.protocol !== 'https:' ||
    /^(localhost|127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(h) ||
    h.endsWith('.internal') || h.endsWith('.local')
  ) return new Response('Base URL ditolak', { status: 400 });

  const base = baseUrl.trim().replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  let url, body;

  if (type === 'anthropic') {
    url = base + '/v1/messages';
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    body = { model, max_tokens: 4096, stream: true, messages };
    if (system) body.system = system;
  } else if (type === 'responses') {
    url = base + '/responses';
    headers['Authorization'] = 'Bearer ' + key;
    body = { model, stream: true, input: messages };
    if (system) body.instructions = system;
  } else {
    url = base + '/chat/completions';
    headers['Authorization'] = 'Bearer ' + key;
    body = {
      model, stream: true,
      messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
    };
  }

  try {
    const up = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
    return new Response(up.body, {
      status: up.status,
      headers: {
        'Content-Type': up.headers.get('content-type') || 'text/plain',
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return new Response('Gagal menghubungi provider: ' + e.message, { status: 502 });
  }
}
