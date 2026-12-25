export const toDocument = (html) => new DOMParser().parseFromString(html, 'text/html');

/** Plain text that keeps paragraph and list breaks. */
export function htmlToText(html) {
  const spaced = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<li[^>]*>\s*(<p[^>]*>)?/gi, '\n- ')
    .replace(/<(br|\/p|\/div|\/h\d|\/ul|\/ol|\/section|\/tr)[^>]*>/gi, '\n');
  return (toDocument(spaced).body?.textContent ?? '')
    .replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const compact = (fields) =>
  Object.fromEntries(Object.entries(fields).filter(([, v]) => (Array.isArray(v) ? v.length : v)));

export const clean = (value) => (value ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;]$/, '');

const MODES = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site' };

const ALIASES = { usa: 'United States', us: 'United States', 'u.s.': 'United States', uk: 'United Kingdom', 'u.k.': 'United Kingdom', uae: 'United Arab Emirates' };
let countries;
/** The country a word names, or an empty string. "Karnataka" is not one, "India" is. */
export function asCountry(word) {
  if (!countries) {
    const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
    countries = new Map();
    for (let a = 65; a <= 90; a += 1) {
      for (let b = 65; b <= 90; b += 1) {
        const name = names.of(String.fromCharCode(a, b));
        if (name) countries.set(name.toLowerCase(), name);
      }
    }
  }
  const key = word.toLowerCase();
  return ALIASES[key] ?? countries.get(key) ?? '';
}

/** "Bengaluru, Karnataka, India (Hybrid)" becomes its parts. "India, Bengaluru" works too. */
export function splitPlace(input) {
  let workMode = '';
  const rest = clean(input).replace(/\(?\b(remote|hybrid|on-?site)\b\)?/gi, (_, mode) => {
    workMode = MODES[mode.toLowerCase().replace('-', '')];
    return '';
  });
  const parts = rest.split(/\s*[,|]\s*|\s+-\s+/).map((p) => p.replace(/^[\s()–-]+|[\s()–-]+$/g, '')).filter(Boolean);
  // "Singapore" and "Georgia" can be a city or state too, so the last part is tried first.
  const at = parts.length ? [parts.length - 1, 0].find((i) => asCountry(parts[i])) ?? -1 : -1;
  const country = at >= 0 ? asCountry(parts[at]) : '';
  const local = parts.filter((_, i) => i !== at);
  return compact({ city: local[0], state: local[1], country, workMode });
}
