/*
 * Job boards that publish postings through an open API made for this purpose. The API gives more
 * complete details than the page. Each entry turns a link into a request and the answer into
 * schema.org JobPosting fields, the same shape most career pages embed.
 */

const decodeEntities = (html = '') =>
  html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const place = (address) => ({ '@type': 'Place', address: typeof address === 'string' ? address : { '@type': 'PostalAddress', ...address } });
const section = (title, html) => (html ? `${title ? `<h3>${title}</h3>` : ''}${html}` : '');

const greenhouse = {
  request(url) {
    const match = /(^|\.)greenhouse\.io$/.test(url.hostname) && url.pathname.match(/^\/([\w-]+)\/jobs\/(\d+)/);
    if (match) return `https://boards-api.greenhouse.io/v1/boards/${match[1]}/jobs/${match[2]}`;
    const board = url.searchParams.get('for');
    const id = url.searchParams.get('token');
    return /(^|\.)greenhouse\.io$/.test(url.hostname) && /^[\w-]+$/.test(board ?? '') && /^\d+$/.test(id ?? '')
      ? `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}` : null;
  },
  toPosting: (job) => ({
    title: job.title,
    description: decodeEntities(job.content),
    hiringOrganization: { name: job.company_name },
    jobLocation: job.location?.name && place(job.location.name),
  }),
};

const LEVER_MODES = { remote: 'Remote', hybrid: 'Hybrid', 'on-site': 'On-site', onsite: 'On-site' };
const lever = {
  request(url) {
    const match = /^jobs\.(eu\.)?lever\.co$/.test(url.hostname) && url.pathname.match(/^\/([\w.-]+)\/([\da-f-]{36})/i);
    return match ? `https://api.${url.hostname.includes('.eu.') ? 'eu.' : ''}lever.co/v0/postings/${match[1]}/${match[2]}` : null;
  },
  // Lever's API leaves out the company name. The page's own title fills that in.
  needsPage: true,
  toPosting: (job) => ({
    title: job.text,
    description: [job.description, ...(job.lists ?? []).map((l) => section(l.text, `<ul>${l.content}</ul>`)), job.additional].filter(Boolean).join(''),
    employmentType: job.categories?.commitment,
    jobLocation: (job.categories?.allLocations ?? [job.categories?.location]).filter(Boolean).map((name) => place({ addressLocality: name, addressCountry: job.country })),
    workMode: LEVER_MODES[job.workplaceType?.toLowerCase()],
    baseSalary: job.salaryRange && {
      currency: job.salaryRange.currency,
      value: { minValue: job.salaryRange.min, maxValue: job.salaryRange.max, unitText: job.salaryRange.interval?.match(/year|month|week|day|hour/i)?.[0] },
    },
  }),
};

const smartRecruiters = {
  request(url) {
    const match = /^(jobs|careers)\.smartrecruiters\.com$/.test(url.hostname) && url.pathname.match(/^\/([\w-]+)\/(\d{6,})/);
    return match ? `https://api.smartrecruiters.com/v1/companies/${match[1]}/postings/${match[2]}` : null;
  },
  toPosting: (job) => {
    const s = job.jobAd?.sections ?? {};
    const { city, region, country, address, remote, hybrid } = job.location ?? {};
    return {
      title: job.name,
      description: [s.jobDescription, s.qualifications, s.additionalInformation, s.companyDescription].map((x) => section(x?.title, x?.text)).join(''),
      hiringOrganization: { name: job.company?.name },
      employmentType: job.typeOfEmployment?.label,
      industry: job.industry?.label,
      jobLocation: place({ streetAddress: address, addressLocality: city, addressRegion: region, addressCountry: country }),
      workMode: hybrid ? 'Hybrid' : remote ? 'Remote' : undefined,
    };
  },
};

const BOARDS = [greenhouse, lever, smartRecruiters];

export function boardFor(url) {
  for (const board of BOARDS) {
    const api = board.request(url);
    if (api) return { ...board, api };
  }
  return null;
}

/** Company sites often show a Greenhouse job inside their own page: ?gh_jid=123. */
export function embeddedGreenhouse(url, html) {
  const id = url.searchParams.get('gh_jid');
  const board = html.match(/greenhouse\.io\/(?:embed\/job_board(?:\/js)?\?for=|v1\/boards\/)([\w-]+)/)?.[1];
  return id && /^\d+$/.test(id) && board ? new URL(`https://boards.greenhouse.io/${board}/jobs/${id}`) : null;
}

export const postingScript = (posting) =>
  `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', ...posting }).replace(/</g, '\\u003c')}</script>`;
