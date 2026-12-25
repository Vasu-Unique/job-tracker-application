import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';

const TIMEOUT = 12_000;
const MAX_BYTES = 4_000_000;
const MAX_REDIRECTS = 5;

export class ReadError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/* The reader opens addresses that a person typed, so it must never reach private machines. */
const blocked = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked.addSubnet(address, prefix, 'ipv4');

export function isPublicAddress(address) {
  if (net.isIPv4(address)) return !blocked.check(address, 'ipv4');
  // Global unicast only. This leaves out loopback, link-local, unique-local and mapped IPv4.
  return /^[23][0-9a-f]{3}:/i.test(address) && !/^(2001:0?:|2001:db8:|2002:)/i.test(address);
}

/** Checked at connection time, so a name cannot resolve to a different address after the check. */
function publicLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (error, found) => {
    if (error) return callback(error);
    if (!found.length || !found.every((f) => isPublicAddress(f.address))) return callback(new ReadError('NOT_ALLOWED'));
    return options.all ? callback(null, found) : callback(null, found[0].address, found[0].family);
  });
}

export function assertAllowed(url) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const ok = /^https?:$/.test(url.protocol) && !url.port && !url.username
    && (net.isIP(host) ? isPublicAddress(host) : host.includes('.') && !/\.(local|internal|localhost)$/i.test(host));
  if (!ok) throw new ReadError('NOT_ALLOWED');
}

function request(url, accept) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http;
    const req = client.get(url, {
      lookup: publicLookup,
      signal: AbortSignal.timeout(TIMEOUT),
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; Trackly/1.0; personal job tracker)',
        accept,
        'accept-language': 'en',
        'accept-encoding': 'gzip, br, deflate',
      },
    }, (res) => {
      const unzip = { gzip: zlib.createGunzip, br: zlib.createBrotliDecompress, deflate: zlib.createInflate }[res.headers['content-encoding']];
      const body = unzip ? res.pipe(unzip()) : res;
      const chunks = [];
      let size = 0;
      body.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_BYTES) req.destroy(new ReadError('TOO_LARGE'));
        else chunks.push(chunk);
      });
      body.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      body.on('error', reject);
      res.on('error', reject);
    });
    req.on('error', reject);
  });
}

function decode(body, contentType) {
  const charset = contentType.match(/charset=["']?([\w-]+)/i)?.[1]
    ?? body.subarray(0, 2048).toString('latin1').match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  try {
    return new TextDecoder(charset ?? 'utf-8').decode(body);
  } catch {
    return body.toString('utf8');
  }
}

/** Opens one public page. Returns { url, text }, or throws a ReadError with a code. */
export async function fetchPage(input, accept = 'text/html,application/xhtml+xml') {
  let url = new URL(input);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      assertAllowed(url);
      const { status, headers, body } = await request(url, accept);
      if (status >= 300 && status < 400 && headers.location) {
        url = new URL(headers.location, url);
        continue;
      }
      if (status === 404 || status === 410) throw new ReadError('GONE');
      if ([401, 403, 407, 429, 451, 503, 999].includes(status)) throw new ReadError('BLOCKED');
      if (status !== 200) throw new ReadError('FAILED');
      const type = headers['content-type'] ?? '';
      if (type && !/html|xml|json|text\/plain/i.test(type)) throw new ReadError('NOT_A_PAGE');
      return { url: url.href, text: decode(body, type) };
    }
    throw new ReadError('FAILED');
  } catch (error) {
    if (error instanceof ReadError) throw error;
    if (['AbortError', 'TimeoutError'].includes(error.name)) throw new ReadError('TIMEOUT');
    throw new ReadError(error.code === 'ENOTFOUND' ? 'NOT_FOUND' : 'FAILED');
  }
}
