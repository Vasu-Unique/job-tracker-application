import { ReadError } from './fetchPage.js';
import { readPosting } from './readPosting.js';

/** GET /api/read-posting?url=… for any Node server: the Vite dev server, or a Vercel function. */
export async function handleReadPosting(req, res) {
  const send = (status, body) => {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.end(JSON.stringify(body));
  };
  // Only Trackly's own pages may use the reader.
  if (req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') return send(403, { error: 'NOT_ALLOWED' });
  try {
    const target = new URL(req.url, 'http://trackly').searchParams.get('url');
    if (!target || target.length > 4000 || !URL.canParse(target)) throw new ReadError('NOT_ALLOWED');
    return send(200, await readPosting(target));
  } catch (error) {
    return send(200, { error: error instanceof ReadError ? error.code : 'FAILED' });
  }
}
