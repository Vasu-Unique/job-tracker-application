import { parseUrl } from '@/utils/urls';
import { clean, compact, htmlToText, splitPlace } from './readerUtils';

/* What the large job sites say in their page titles and markup. */

const isSite = (host, name) => new RegExp(`(^|\\.)${name}\\.[a-z.]+$`).test(host);

function linkedInTitle(title, text) {
  const plain = title.replace(/^\(\d+\+?\)\s*/, '').replace(/\s*\|\s*LinkedIn( Jobs)?\s*$/i, '');
  // Public page: "Acme hiring Product Designer in Bengaluru, Karnataka, India"
  const open = plain.match(/^(.+?) hiring (.+?)(?: in ([^|]+))?$/);
  if (open) return compact({ companyName: open[1], title: open[2], ...splitPlace(open[3]) });
  // Public page, newer form: "Product Designer at Acme — Bengaluru, Karnataka, India"
  const dashed = plain.match(/^(.+) at (.+?) — (.+)$/);
  if (dashed) return compact({ title: dashed[1], companyName: dashed[2], ...splitPlace(dashed[3]) });
  // Signed in: "Product Designer | Acme"
  const [role, company, extra] = plain.split(/\s*\|\s*/);
  const team = readHiringTeam(text);
  return company && !extra ? { title: role, companyName: company, ...team } : team;
}

/** The person LinkedIn shows under "Meet the hiring team". */
function readHiringTeam(text) {
  const after = text.split(/^(?:meet the hiring team|direct message the job poster.*)\s*$/im)[1];
  if (!after) return {};
  const lines = after.split('\n').map((l) => clean(l)).filter(Boolean).slice(0, 8)
    .filter((l) => !/^[·•]|^(1st|2nd|3rd)\b|degree|connection|verified|premium|^message$|follow|^job poster$/i.test(l))
    .filter((l, i, all) => all.indexOf(l) === i);
  return compact({ recruiterName: lines[0]?.length <= 60 ? lines[0] : '', recruiterDesignation: lines[1]?.length <= 120 ? lines[1] : '' });
}

export function readSiteTitle(host, title, text) {
  if (isSite(host, 'linkedin')) return linkedInTitle(title, text);
  if (isSite(host, 'naukri')) {
    // "UX Designer - Bengaluru - Acme - 1 to 2 years of experience"
    const parts = title.split(/\s+-\s+/);
    const years = parts.at(-1)?.match(/^(\d+)\s*to\s*(\d+)\s*years/i);
    if (!years || parts.length < 4) return {};
    return compact({
      title: parts.slice(0, -3).join(' - '), city: parts.at(-3).split(/\s*,\s*/).slice(0, 4).join(' / '),
      companyName: parts.at(-2), experience: `${years[1]}-${years[2]} years`,
    });
  }
  if (isSite(host, 'indeed')) {
    // "Product Designer - Bengaluru, Karnataka - Indeed.com"
    const parts = title.split(/\s+-\s+/);
    if (parts.length < 3 || !/indeed/i.test(parts.at(-1))) return {};
    return compact({ title: parts.slice(0, -2).join(' - '), ...splitPlace(parts.at(-2)), country: '' });
  }
  if (/^jobs\.(eu\.)?lever\.co$/.test(host)) {
    // "Acme - Product Designer"
    const [company, ...role] = title.split(/\s+-\s+/);
    return role.length ? { companyName: company, title: role.join(' - ') } : {};
  }
  if (host === 'jobs.ashbyhq.com') {
    const match = title.match(/^(.+) @ (.+)$/);
    return match ? { title: match[1], companyName: match[2] } : {};
  }
  return {};
}

export function readSiteMarkup(host, doc) {
  const text = (selector) => clean(doc.querySelector(selector)?.textContent);
  if (isSite(host, 'linkedin')) {
    const criteria = Object.fromEntries([...doc.querySelectorAll('.description__job-criteria-item')].map((item) => [
      clean(item.querySelector('h3')?.textContent).toLowerCase(), clean(item.querySelector('span')?.textContent),
    ]));
    const body = doc.querySelector('.show-more-less-html__markup') ?? doc.querySelector('.description__text');
    const person = doc.querySelector('.message-the-recruiter');
    return compact({
      title: text('.top-card-layout__title'),
      companyName: text('.topcard__org-name-link') || text('.topcard__flavor'),
      ...splitPlace(text('.topcard__flavor--bullet')),
      description: body ? htmlToText(body.innerHTML) : '',
      employmentType: /^(full-time|part-time|contract|internship)$/i.test(criteria['employment type'] ?? '') ? criteria['employment type'] : '',
      companyIndustry: criteria.industries,
      postedSalary: text('.compensation__salary').replace(/\.00\b/g, ''),
      recruiterName: clean(person?.querySelector('.base-main-card__title')?.textContent),
      recruiterDesignation: clean(person?.querySelector('.base-main-card__subtitle')?.textContent),
      recruiterLinkedin: parseUrl(person?.querySelector('a[href*="/in/"]')?.getAttribute('href'))?.href.split('?')[0],
    });
  }
  if (isSite(host, 'indeed')) {
    const body = doc.querySelector('#jobDescriptionText');
    return compact({
      companyName: text('[data-company-name="true"], [data-testid="inlineHeader-companyName"]'),
      ...splitPlace(text('[data-testid="job-location"], [data-testid="inlineHeader-companyLocation"]')),
      description: body ? htmlToText(body.innerHTML) : '',
    });
  }
  return {};
}
