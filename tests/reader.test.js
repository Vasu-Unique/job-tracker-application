import { beforeEach, describe, expect, it } from 'vitest';
import { assertAllowed, isPublicAddress } from '../server/fetchPage.js';
import { boardFor } from '../server/jobBoards.js';
import { canonicalJobUrl, isWall, readPosting, slim } from '../server/readPosting.js';
import { readCapture } from '@/features/job-extraction/capture';
import { parsePosting } from '@/features/job-extraction/parsePosting';
import { splitPlace } from '@/features/job-extraction/readerUtils';
import { extractFromCapture, extractFromUrl, setProvider } from '@/services/extractionService';

const LONG = 'You will shape the product with research, flows and prototypes, working closely with engineers every day of the week. ';
const jsonLd = (job) => `<html><body><script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', ...job })}</script></body></html>`;

describe('address safety', () => {
  it('refuses private machines and odd addresses', () => {
    for (const a of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.1.1', '172.20.0.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1']) expect(isPublicAddress(a), a).toBe(false);
    expect(isPublicAddress('93.184.216.34')).toBe(true);
    expect(isPublicAddress('2606:2800:220:1::1')).toBe(true);
    for (const u of ['http://localhost/x', 'http://127.0.0.1/', 'http://2130706433/', 'http://[::1]/', 'ftp://a.com/', 'https://a.com:8080/', 'https://u:p@a.com/', 'http://printer.local/']) {
      expect(() => assertAllowed(new URL(u)), u).toThrow();
    }
    expect(() => assertAllowed(new URL('https://careers.acme.com/1'))).not.toThrow();
  });
});

describe('finding the right page', () => {
  it('turns search and apply links into the job page', () => {
    expect(canonicalJobUrl('https://www.linkedin.com/jobs/search/?currentJobId=123&f=1').href).toBe('https://www.linkedin.com/jobs/view/123');
    expect(canonicalJobUrl('https://in.linkedin.com/jobs/view/ux-designer-at-acme-456?trk=a').href).toBe('https://www.linkedin.com/jobs/view/456');
    expect(canonicalJobUrl('https://in.indeed.com/jobs?q=ux&vjk=abc123').href).toBe('https://in.indeed.com/viewjob?jk=abc123');
    expect(canonicalJobUrl('https://jobs.lever.co/acme/3c22a84f-7eb6-4105-aa3b-7698322a98af/apply').pathname).not.toMatch(/apply/);
  });
  it('knows the open job board APIs', () => {
    expect(boardFor(new URL('https://job-boards.greenhouse.io/acme/jobs/75')).api).toBe('https://boards-api.greenhouse.io/v1/boards/acme/jobs/75');
    expect(boardFor(new URL('https://jobs.lever.co/acme/3c22a84f-7eb6-4105-aa3b-7698322a98af')).api).toContain('api.lever.co/v0/postings/acme/3c22');
    expect(boardFor(new URL('https://jobs.smartrecruiters.com/Acme/743999-designer')).api).toContain('/companies/Acme/postings/743999');
    expect(boardFor(new URL('https://careers.acme.com/1'))).toBeNull();
  });
  it('recognises sign-in walls and drops scripts', () => {
    expect(isWall('<title>Sign In | LinkedIn</title>', 'https://x.com')).toBe(true);
    expect(isWall('<title>Security Engineer at Acme</title>', 'https://x.com/jobs/1')).toBe(false);
    expect(slim('<script>x</script><script type="application/ld+json">{}</script><style>y</style>')).toBe('<script type="application/ld+json">{}</script>');
  });
  it('reads a Greenhouse job, also when embedded in a company site', async () => {
    const api = { title: 'UX Designer', company_name: 'Acme', location: { name: 'Bengaluru, Karnataka, India' }, content: '&lt;p&gt;Hybrid role. 3+ years of experience in Figma.&lt;/p&gt;' };
    const fetcher = async (url) => (url.includes('boards-api')
      ? { url, text: JSON.stringify(api) }
      : { url, text: '<title>Careers</title><script src="https://boards.greenhouse.io/embed/job_board/js?for=acme"></script>' });
    for (const link of ['https://job-boards.greenhouse.io/acme/jobs/75', 'https://acme.com/careers?gh_jid=75']) {
      const { html, url } = await readPosting(link, fetcher);
      expect(parsePosting(html, url)).toMatchObject({ title: 'UX Designer', companyName: 'Acme', city: 'Bengaluru', state: 'Karnataka', country: 'India', workMode: 'Hybrid', experience: '3+ years', skills: ['Figma'] });
    }
  });
  it('falls back to the page when an API fails', async () => {
    const fetcher = async (url) => {
      if (url.includes('api.lever.co')) throw Object.assign(new Error(), { code: 'FAILED' });
      return { url, text: `<title>Acme - UX Designer</title><h1>UX Designer</h1><p>${LONG}</p>` };
    };
    const { html, url } = await readPosting('https://jobs.lever.co/acme/3c22a84f-7eb6-4105-aa3b-7698322a98af', fetcher);
    expect(parsePosting(html, url)).toMatchObject({ title: 'UX Designer', companyName: 'Acme' });
  });
});

describe('reading details', () => {
  it('reads every part of a JobPosting', () => {
    expect(parsePosting(jsonLd({
      title: 'Product Designer &amp; Researcher', hiringOrganization: { name: 'Acme', sameAs: 'https://acme.com' }, industry: 'Software',
      employmentType: ['FULL_TIME'], description: `<p>${LONG}</p>`, jobLocation: [{ address: { addressLocality: 'Pune', addressCountry: 'IN' } }, { address: { addressLocality: 'Mumbai', addressRegion: 'MH', addressCountry: 'IN' } }],
      baseSalary: { currency: 'INR', value: { minValue: 1800000, maxValue: 2500000, unitText: 'YEAR' } },
    }))).toMatchObject({
      title: 'Product Designer & Researcher', companyName: 'Acme', companyWebsite: 'https://acme.com/', companyIndustry: 'Software', employmentType: 'Full-time',
      city: 'Pune / Mumbai', country: 'India', postedSalary: '₹18,00,000 to ₹25,00,000 per year',
    });
  });
  it('does not take company blurbs for facts about the job', () => {
    const fields = parsePosting(jsonLd({ title: 'Designer', hiringOrganization: 'Acme', description: `<p>Trusted for 20+ years. We have remote team members across Europe. For adjustments write to accommodations@acme.com. ${LONG}</p>` }));
    for (const key of ['workMode', 'experience', 'recruiterEmail', 'postedSalary', 'employmentType']) expect(fields[key], key).toBeUndefined();
  });
  it('reads office days as hybrid', () => {
    expect(parsePosting('Must be willing to work from an office 4 days per week. Have 5+ years experience designing software.')).toMatchObject({ workMode: 'Hybrid', experience: '5+ years' });
  });
  it('reads a public LinkedIn page with its recruiter', () => {
    const html = `<html><head><title>Acme hiring UX Designer in Bengaluru, Karnataka, India | LinkedIn</title></head><body>
      <h1 class="top-card-layout__title">UX Designer</h1><a class="topcard__org-name-link"> Acme </a><span class="topcard__flavor--bullet">Bengaluru, Karnataka, India</span>
      <div class="message-the-recruiter"><a href="https://in.linkedin.com/in/asha-k?trk=x"></a><h3 class="base-main-card__title">Asha K</h3><h4 class="base-main-card__subtitle">Talent Lead</h4></div>
      <div class="show-more-less-html__markup"><p>${LONG}</p></div>
      <li class="description__job-criteria-item"><h3>Employment type</h3><span>Full-time</span></li><li class="description__job-criteria-item"><h3>Industries</h3><span>Software</span></li></body></html>`;
    expect(parsePosting(html, 'https://www.linkedin.com/jobs/view/1')).toMatchObject({
      title: 'UX Designer', companyName: 'Acme', city: 'Bengaluru', country: 'India', employmentType: 'Full-time', companyIndustry: 'Software',
      recruiterName: 'Asha K', recruiterDesignation: 'Talent Lead', recruiterLinkedin: 'https://in.linkedin.com/in/asha-k',
    });
  });
  it('copes with a recruiter shown twice and no role', () => {
    const html = `<title>UX Designer at Acme — Bengaluru, Karnataka, India | LinkedIn Jobs</title><div class="message-the-recruiter"><p>Direct message the job poster from Acme</p><span>Asha K</span><h3 class="base-main-card__title">Asha K</h3></div><div class="description__text"><div class="show-more-less-html__markup"><p>${LONG}</p><p>Skills: ux design,figma</p></div><button>Show more</button></div>`;
    const fields = parsePosting(html, 'https://www.linkedin.com/jobs/view/1');
    expect(fields).toMatchObject({ title: 'UX Designer', companyName: 'Acme', state: 'Karnataka', recruiterName: 'Asha K', skills: ['Figma', 'Ux design'] });
    expect(fields.recruiterDesignation).toBeUndefined();
    expect(fields.description).not.toMatch(/Show more/);
  });
  it('skips an address meant for reporting scams', () => {
    expect(parsePosting('If anyone asks for payment, treat it as fraudulent and report it to talent@acme.com.').recruiterEmail).toBeUndefined();
    expect(parsePosting('Send your portfolio to asha@acme.com.').recruiterEmail).toBe('asha@acme.com');
  });
  it('reads microdata', () => {
    expect(parsePosting(`<div itemscope itemtype="https://schema.org/JobPosting"><h1 itemprop="title">Designer</h1><span itemprop="hiringOrganization"><meta itemprop="name" content="Acme"></span><meta itemprop="addressLocality" content="Kochi"><div itemprop="description"><p>${LONG}</p></div></div>`))
      .toMatchObject({ title: 'Designer', companyName: 'Acme', city: 'Kochi' });
  });
  it('splits places', () => {
    expect(splitPlace('Bengaluru, Karnataka, India (Hybrid)')).toEqual({ city: 'Bengaluru', state: 'Karnataka', country: 'India', workMode: 'Hybrid' });
    expect(splitPlace('India, Hyderabad')).toEqual({ city: 'Hyderabad', country: 'India' });
    expect(splitPlace('Noida, Uttar Pradesh')).toEqual({ city: 'Noida', state: 'Uttar Pradesh' });
    expect(splitPlace('India')).toEqual({ country: 'India' });
    expect(splitPlace('Remote')).toEqual({ workMode: 'Remote' });
  });
  it('reads Indian salary and years', () => {
    expect(parsePosting('Experience: 3 to 6 years of experience\nCTC 12-18 LPA')).toMatchObject({ experience: '3-6 years', postedSalary: '12-18 LPA' });
  });
});

describe('capture from the browser', () => {
  const capture = (page) => `#capture=${encodeURIComponent(JSON.stringify(page))}`;
  it('reads a signed-in LinkedIn screen', () => {
    const page = readCapture(capture({
      url: 'https://www.linkedin.com/jobs/view/99/', title: '(3) UX Designer | Acme | LinkedIn', jsonLd: [],
      text: `Acme\nUX Designer\nMeet the hiring team\nAsha K\n• 2nd\nTalent Lead at Acme\nJob poster\nMessage\nAbout the job\n${LONG}\nThis is a remote role.\nSet alert for similar jobs\nOther job`,
    }));
    const { fields } = extractFromCapture(page);
    expect(fields).toMatchObject({ title: 'UX Designer', companyName: 'Acme', source: 'LinkedIn', recruiterName: 'Asha K', recruiterDesignation: 'Talent Lead at Acme', workMode: 'Remote' });
    expect(fields.description).not.toMatch(/Other job|hiring team/);
  });
  it('reads a Naukri screen from its title', () => {
    const { fields } = extractFromCapture(readCapture(capture({ url: 'https://www.naukri.com/job-listings-x-1', title: 'UX/UI Designer - Bengaluru - Acme - 1 to 2 years of experience', jsonLd: [], text: `Job description\n${LONG}` })));
    expect(fields).toMatchObject({ title: 'UX/UI Designer', companyName: 'Acme', city: 'Bengaluru', experience: '1-2 years', source: 'Naukri' });
  });
  it('ignores damaged captures', () => {
    expect(readCapture('#capture=%7Bbad')).toBeNull();
    expect(readCapture('')).toBeNull();
  });
});

describe('what the person is told', () => {
  beforeEach(() => setProvider({ fetchPage: async () => ({ url: 'https://acme.com/1', html: '<h1>Welcome</h1>' }) }));
  it('says so when a page has no job in it', async () => {
    expect(await extractFromUrl('https://acme.com/1')).toMatchObject({ outcome: 'blocked', code: 'UNREADABLE' });
  });
  it('keeps the link and explains each failure', async () => {
    setProvider({ fetchPage: async () => { throw Object.assign(new Error(), { code: 'GONE' }); } });
    const result = await extractFromUrl('https://acme.com/1');
    expect(result.message).toMatch(/no longer online/);
    expect(result.fields.url).toBe('https://acme.com/1');
  });
});
