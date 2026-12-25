const TRACKING = /^(utm_.*|trk|trkinfo|ref|src|gclid|fbclid|lipi|refid|trackingid|position|pagenum|from)$/i;

/** Accepts "careers.acme.com/job/1" as well as a full URL. Returns a URL or null. */
export function parseUrl(input) {
  const raw = (input ?? '').trim();
  if (!raw || /\s/.test(raw)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol)) return null;
    return /^[^.]+(\.[^.]+)+$/.test(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

/** Only ever render links that are http(s); anything else is shown as text. */
export const safeHref = (input) => parseUrl(input)?.href ?? null;

export const hostOf = (input) => parseUrl(input)?.hostname.replace(/^www\./, '') ?? '';

/** The same posting shared from two places must produce the same key. */
export function urlKey(input) {
  const url = parseUrl(input);
  if (!url) return '';
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const q = url.searchParams;

  if (/(^|\.)linkedin\.com$/.test(host)) {
    const id = q.get('currentJobId') ?? url.pathname.match(/\/jobs\/view\/(?:.*-)?(\d+)/)?.[1];
    if (id) return `linkedin:${id}`;
  }
  if (/(^|\.)indeed\.[a-z.]+$/.test(host)) {
    const id = q.get('jk') ?? q.get('vjk');
    if (id) return `indeed:${id}`;
  }
  const query = [...q.entries()]
    .filter(([k]) => !TRACKING.test(k))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  return `${host}${url.pathname.replace(/\/+$/, '')}${query ? `?${query}` : ''}`;
}
