/*
 * One-click capture. Some sites refuse automatic readers but show the job to the person looking
 * at it. The bookmark below hands over what is on that person's screen: nothing hidden, no
 * sign-in details, and only when they click it. It travels in the address after "#", which
 * browsers never send to a server.
 */
function collect(app) {
  const pick = (list, fn) => Array.prototype.map.call(document.querySelectorAll(list), fn);
  const main = document.querySelector('main,article,[role=main]') || document.body;
  const page = {
    url: location.href,
    title: document.title,
    heading: (document.querySelector('h1') || {}).innerText || '',
    jsonLd: pick('script[type="application/ld+json"]', (s) => s.textContent).filter((s) => s.length < 60000 && s.includes('JobPosting')).slice(0, 2),
    siteName: (document.querySelector('meta[property="og:site_name"]') || {}).content || '',
    text: (String(getSelection()).length > 200 ? String(getSelection()) : main.innerText).slice(0, 30000),
  };
  window.open(`${app}#capture=${encodeURIComponent(JSON.stringify(page))}`, '_blank');
}

export const captureBookmark = (app) => `javascript:${encodeURIComponent(`(${collect.toString()})(${JSON.stringify(app)})`)}`;

const text = (value, limit) => (typeof value === 'string' ? value.slice(0, limit) : '');

/** Turns the address back into a page for the parser, or null when there is no capture. */
export function readCapture(hash) {
  if (!hash.startsWith('#capture=')) return null;
  try {
    const raw = JSON.parse(decodeURIComponent(hash.slice('#capture='.length)));
    return {
      url: text(raw.url, 4000),
      title: text(raw.title, 400),
      heading: text(raw.heading, 200),
      jsonLd: Array.isArray(raw.jsonLd) ? raw.jsonLd.filter((s) => typeof s === 'string').slice(0, 2) : [],
      meta: { 'og:site_name': text(raw.siteName, 100) },
      text: text(raw.text, 30000),
    };
  } catch {
    return null;
  }
}
