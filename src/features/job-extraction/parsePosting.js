import { EMPLOYMENT_TYPES } from '@/data/constants';
import { SKILLS } from '@/data/skills';
import { hostOf, parseUrl } from '@/utils/urls';
import { readSiteTitle, readSiteMarkup } from './siteReaders';
import { titleCase } from '@/utils/text';
import { clean, compact, splitPlace, toDocument, htmlToText } from './readerUtils';

export { htmlToText };

/*
 * Reads job details from a page or pasted text, in order of trust: JobPosting data the site
 * embeds, the site's own markup, its page title, then the visible text.
 * A field that is not found is left out of the result. Nothing is invented.
 */

const str = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');
const nameOf = (value) => str(value) || str(value?.name);
const listOf = (value) => [value].flat().filter(Boolean);

/* ---------- JobPosting data ---------- */

function findJobPosting(blocks) {
  const queue = blocks.flatMap((block) => {
    try {
      return [JSON.parse(block)].flat();
    } catch {
      return []; // skip malformed blocks
    }
  });
  while (queue.length) {
    const node = queue.shift();
    if (!node || typeof node !== 'object') continue;
    if (listOf(node['@type']).includes('JobPosting')) return node;
    queue.push(...listOf(node['@graph']), ...listOf(node.mainEntity));
  }
  return null;
}

const EMPLOYMENT = [
  [/intern/i, 'Internship'], [/part.?time/i, 'Part-time'], [/freelance/i, 'Freelance'],
  [/contract|temporary|fixed.?term/i, 'Contract'], [/full.?time|permanent|regular/i, 'Full-time'],
];
const readEmployment = (value) => {
  const text = listOf(value).map(str).join(' ');
  const found = EMPLOYMENT.filter(([pattern]) => pattern.test(text)).map(([, label]) => label);
  return found.length === 1 && EMPLOYMENT_TYPES.some((t) => t.value === found[0]) ? found[0] : '';
};

const countryName = (value) => {
  const code = nameOf(value);
  if (!/^[a-z]{2}$/i.test(code)) return code;
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

function readLocations(job) {
  const places = listOf(job.jobLocation).map((location) => {
    const address = location.address ?? location;
    if (typeof address === 'string') return splitPlace(address);
    const written = str(address.addressLocality);
    const city = written === written.toLowerCase() ? titleCase(written) : written;
    // Some sites put "Bengaluru, Karnataka, India" into the city alone.
    const parts = city.includes(',') && !str(address.addressRegion) ? splitPlace(city) : { city };
    return {
      ...parts,
      state: str(address.addressRegion) || parts.state,
      country: countryName(address.addressCountry) || parts.country,
      venue: str(address.streetAddress),
    };
  });
  // A job open in several places lists each city, and a state or country only if they all share it.
  const all = (key) => [...new Set(places.map((p) => p[key]).filter(Boolean))];
  const shared = (key) => (all(key).length === 1 ? all(key)[0] : '');
  return { city: all('city').slice(0, 4).join(' / '), state: shared('state'), country: shared('country'), venue: shared('venue'), workMode: shared('workMode') };
}

function readSalary(salary) {
  if (!salary) return '';
  if (typeof salary !== 'object') return str(salary);
  const { value, currency } = salary;
  const money = (amount) => {
    const number = Number(amount);
    if (!Number.isFinite(number) || number <= 0) return '';
    try {
      return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(number);
    } catch {
      return number.toLocaleString('en');
    }
  };
  const range = typeof value === 'object' && value
    ? [...new Set([money(value.minValue ?? value.value), money(value.maxValue)].filter(Boolean))].join(' to ')
    : money(value);
  const unit = str(value?.unitText ?? salary.unitText).toLowerCase();
  return range && unit ? `${range} per ${unit}` : range;
}

function readExperience(value) {
  if (typeof value === 'string') return clean(htmlToText(value)).slice(0, 80);
  const months = Number(value?.monthsOfExperience);
  return months > 0 ? `${+(months / 12).toFixed(1)}+ years` : '';
}

function fromJobPosting(job) {
  const organisation = [job.hiringOrganization].flat()[0];
  const contact = [job.applicationContact].flat()[0] ?? {};
  const details = [job.description, job.responsibilities, job.qualifications].map(str).filter(Boolean);
  const description = details.filter((d, i) => !details.some((other, n) => n < i && other.includes(d))).map(htmlToText).join('\n\n');
  const locations = readLocations(job);
  return compact({
    title: htmlToText(str(job.title) || str(job.name)),
    companyName: htmlToText(nameOf(organisation)).replace(/^(careers|jobs) at /i, ''),
    companyWebsite: parseUrl(str(organisation?.url) || str([organisation?.sameAs].flat()[0]))?.href,
    companyIndustry: htmlToText(listOf(job.industry).map(nameOf).join(', ')).slice(0, 80),
    description,
    employmentType: readEmployment(job.employmentType),
    experience: readExperience([job.experienceRequirements].flat()[0]),
    skills: listOf(job.skills).flatMap((s) => htmlToText(nameOf(s)).split(/[,;\n•]/)).map((s) => s.trim()).filter((s) => s && s.length <= 40).slice(0, 25),
    ...locations,
    workMode: str(job.workMode) || (/telecommute/i.test(str(job.jobLocationType)) ? 'Remote' : locations.workMode),
    postedSalary: readSalary(job.baseSalary),
    recruiterName: str(contact.name),
    recruiterDesignation: str(contact.jobTitle),
    recruiterEmail: str(contact.email).replace(/^mailto:/i, ''),
    recruiterPhone: str(contact.telephone),
  });
}

/** The same vocabulary written as itemprop attributes in the page. */
function fromMicrodata(doc) {
  const root = doc.querySelector('[itemtype*="schema.org/JobPosting"]');
  if (!root) return {};
  const node = (name) => root.querySelector(`[itemprop="${name}"]`);
  const value = (name) => node(name)?.getAttribute('content')?.trim() || node(name)?.textContent.trim() || '';
  const organisation = node('hiringOrganization');
  return fromJobPosting({
    title: value('title'),
    description: ['description', 'responsibilities', 'qualifications'].map((n) => node(n)?.innerHTML ?? '').join('<br>'),
    hiringOrganization: organisation?.querySelector('[itemprop="name"]')?.getAttribute('content') || organisation?.querySelector('[itemprop="name"]')?.textContent || organisation?.getAttribute('content'),
    employmentType: value('employmentType'),
    industry: value('industry'),
    jobLocation: { address: { streetAddress: value('streetAddress'), addressLocality: value('addressLocality'), addressRegion: value('addressRegion'), addressCountry: value('addressCountry') } },
  });
}

/* ---------- Visible text ---------- */

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SKILL_PATTERNS = SKILLS.map((skill) => [
  skill,
  // Excel, Spark and similar are only skills when capitalised.
  new RegExp(`(^|[^\\w.])${escape(skill)}(?![\\w+#]|\\.\\w)`, /^(Excel|Spark|Swift|Rust|Express\.js|Notion|Looker|Amplitude|Framer|Sketch|Redis|Tally|React|Scala|Flask|Blender)$/.test(skill) ? '' : 'i'),
]);

function readYears(text) {
  const found = [...text.matchAll(/(minimum(?: of)?|at least|min\.?)?\s*\b(\d{1,2})\s*(?:(?:-|–|to)\s*(\d{1,2}))?\s*(\+)?\s*(?:years?|yrs?)\b/gi)].map((m) => ({
    label: m[3] ? `${m[2]}-${m[3]} years` : m[4] || m[1] ? `${m[2]}+ years` : `${m[2]} years`,
    before: text.slice(Math.max(0, m.index - 50), m.index),
    after: text.slice(m.index + m[0].length, m.index + m[0].length + 80).split(/[.\n]/)[0],
    minimum: Boolean(m[1]),
  }));
  // Years count only when the sentence is about experience, not a company's history.
  const about = found.find((f) => /experience/i.test(f.after) || /experience[^.\n]*$/i.test(f.before))
    ?? found.find((f) => f.minimum || /^\s*(with|in|as|designing|building|working)\b/i.test(f.after));
  return about?.label ?? '';
}

function readWorkMode(text) {
  const label = text.match(/^[ \t*-]*(?:work(?:place)? (?:mode|type|model)|location type)[ \t]*[:–-][ \t]*(remote|hybrid|on-?site)/im)?.[1];
  const days = Number(text.match(/\b([1-5])\s+days?\s+(?:a|per)\s+week\s+(?:in|at|from)\s+(?:the |our )?office/i)?.[1]
    ?? text.match(/\b(?:in|from) (?:the |our |an )?office (?:for )?([1-5]) days? (?:a|per) week/i)?.[1] ?? 0);
  // "We have remote colleagues" says nothing about this job, so only statements about the role count.
  const role = '(?:role|position|job|opportunity|opening|work(?:ing)? (?:model|arrangement|setup|policy|environment))';
  const modes = new Set([
    (new RegExp(`\\bhybrid ${role}\\b`, 'i').test(text) || (days > 0 && days < 5)) && 'Hybrid',
    new RegExp(`\\b(?:fully|100%|completely) remote\\b|\\bremote ${role}\\b|\\bremote-first\\b|\\bwork from home\\b|\\bwfh\\b`, 'i').test(text) && 'Remote',
    (new RegExp(`\\bon-?site ${role}\\b|\\bwork from office\\b|\\bwfo\\b`, 'i').test(text) || days === 5) && 'On-site',
  ].filter(Boolean));
  if (label) return /^on/i.test(label) ? 'On-site' : label[0].toUpperCase() + label.slice(1).toLowerCase();
  return modes.size === 1 ? [...modes][0] : '';
}

const NOT_RECRUITERS = /^(accommodations?|accessibility|privacy|legal|support|help|info|dpo|gdpr|press|no-?reply|security|abuse|sales)[\w.-]*@/i;

export function fromText(text) {
  const labelled = (...names) =>
    clean(text.match(new RegExp(`^[ \\t*-]*(?:${names.join('|')})[ \\t]*[:–][ \\t]*(\\S.{0,118})$`, 'im'))?.[1]);
  const types = EMPLOYMENT_TYPES.map((t) => t.value).filter((type) => ({
    'Full-time': /\bfull[- ]time\b/i,
    'Part-time': /\bpart[- ]time\b/i,
    Contract: /\bcontract(?:[- ]to[- ]hire| role| position|-based)\b/i,
    Internship: /\binternship\b/i,
    Freelance: /\bfreelance (?:role|position|basis)\b/i,
  })[type].test(text));
  const place = splitPlace(labelled('location', 'job location', 'locations?'));
  // An address for reporting scams or asking for adjustments is not the recruiter's.
  const emails = [...text.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi)]
    .filter((m) => !NOT_RECRUITERS.test(m[0]) && !/fraud|scam|phishing|suspicious|report (it|this)|accommodation|adjustment|privacy|disabilit/i.test(text.slice(Math.max(0, m.index - 220), m.index + 60)))
    .map((m) => m[0]);
  const known = SKILL_PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([skill]) => skill);
  const named = labelled('skills', 'key skills', 'required skills', 'must have skills').split(/[,;•|]/).map((s) => s.trim()).filter((s) => s && s.length <= 40);
  const skills = [...known, ...named.filter((s) => !known.some((k) => k.toLowerCase() === s.toLowerCase())).map((s) => s[0].toUpperCase() + s.slice(1))];

  return compact({
    title: labelled('job title', 'title', 'role', 'position', 'designation'),
    companyName: labelled('company', 'company name', 'organi[sz]ation', 'employer'),
    companyIndustry: labelled('industry', 'industry type'),
    description: text.trim(),
    ...place,
    // Two different answers in one text means we do not know, so the field stays empty.
    workMode: place.workMode || readWorkMode(text),
    employmentType: types.length === 1 ? types[0] : '',
    experience: readYears(text),
    skills,
    postedSalary: labelled('salary', 'salary range', 'ctc', 'compensation', 'pay', 'pay range')
      || clean(text.match(/(?:₹|rs\.?|inr)\s*[\d,.]+\s*(?:l|lakhs?|lacs?)?\s*(?:-|–|to)\s*(?:₹|rs\.?|inr)?\s*[\d,.]+\s*(?:l\b|lakhs?|lacs?|lpa|cr)?(?:\s*(?:per annum|p\.?a\.?|a year))?/i)?.[0]
      || text.match(/\b\d{1,3}(?:\.\d+)?\s*(?:-|–|to)\s*\d{1,3}(?:\.\d+)?\s*(?:LPA|lacs? p\.?a\.?|lakhs? p\.?a\.?)/i)?.[0]),
    recruiterName: labelled('recruiter', 'recruiter name', 'contact person', 'hr name', 'contact name', 'job poster'),
    recruiterEmail: emails[0],
    recruiterPhone: clean(text.match(/(?:phone|mobile|call|whatsapp|contact(?: no| number)?|tel)[^\d+\n]{0,12}(\+?\d[\d ()-]{8,16}\d)/i)?.[1]),
    recruiterLinkedin: parseUrl(text.match(/(?:https?:\/\/)?(?:[a-z]+\.)?linkedin\.com\/in\/[\w%-]+/i)?.[0])?.href,
  });
}

/* ---------- Putting it together ---------- */

/** Finds the posting inside a page's text, leaving out menus, similar jobs and footers. */
function trimToPosting(text) {
  const start = text.search(/^(about the job|job description|about the role|job details)\s*:?$/im);
  const body = start >= 0 ? text.slice(start) : text;
  const end = body.search(/^(similar jobs|people also viewed|set alert for similar jobs|jobs you might be interested in|report (this )?job|more jobs .*|show (more|less))\s*$/im);
  return (end > 80 ? body.slice(0, end) : body).replace(/^(about the job|job description)\s*:?\n/i, '').trim();
}

/**
 * page: { url, title, jsonLd: [string], meta: { name: content }, heading, text, doc? }
 * Both a page read by the server and one captured in the browser arrive in this shape.
 */
export function parsePage(page) {
  const job = findJobPosting(page.jsonLd);
  const host = hostOf(page.url);
  const structured = job ? fromJobPosting(job) : page.doc ? fromMicrodata(page.doc) : {};
  const markup = page.doc ? readSiteMarkup(host, page.doc) : {};
  const text = structured.description || markup.description || trimToPosting(page.text ?? '');
  const generic = compact({
    title: clean(page.heading) || clean(page.meta['og:title']),
    // Job sites name themselves here, so it only counts on a company's own page.
    companyName: /linkedin|naukri|indeed|glassdoor|foundit|monster|lever|greenhouse|ashby|workable/i.test(page.meta['og:site_name'] ?? '') ? '' : page.meta['og:site_name'],
  });
  const merged = { ...fromText(text), ...generic, ...readSiteTitle(host, page.title ?? '', page.doc ? '' : page.text ?? ''), ...markup, ...structured };
  if (!merged.description) delete merged.description;
  return merged;
}

export function pageFromHtml(html, url = '') {
  const doc = toDocument(html);
  const body = (doc.querySelector('main, article, [role="main"]') ?? doc.body)?.innerHTML ?? '';
  return {
    url,
    doc,
    title: doc.title,
    heading: doc.querySelector('h1')?.textContent ?? '',
    jsonLd: [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
    meta: Object.fromEntries([...doc.querySelectorAll('meta[property], meta[name]')].map((m) => [m.getAttribute('property') ?? m.getAttribute('name'), m.getAttribute('content')?.trim() ?? ''])),
    text: htmlToText(body),
  };
}

/** Accepts page source or plain text. */
export const parsePosting = (input, url = '') =>
  (/<\/?[a-z][\s\S]*>/i.test(input) ? parsePage(pageFromHtml(input, url)) : fromText(input));
