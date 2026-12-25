/** Example pages for trying the flow. The same parser reads them and real pages. */

const jsonLdPage = `<!doctype html><html><head><title>Senior Product Designer</title>
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'JobPosting',
  title: 'Senior Product Designer',
  hiringOrganization: { '@type': 'Organization', name: 'Harbourline' },
  description: '<p>Harbourline builds scheduling software for ports and ferry operators.</p><p>You will lead design for the operator console, from research on the quayside to shipped interface.</p><ul><li>5+ years designing complex products</li><li>Strong Figma and prototyping skills</li><li>Comfortable running user research</li></ul><p>This is a hybrid role with three days in the office.</p>',
  employmentType: 'FULL_TIME',
  skills: 'Figma, Prototyping, User research, Design systems',
  experienceRequirements: { '@type': 'OccupationalExperienceRequirements', monthsOfExperience: 60 },
  jobLocation: {
    '@type': 'Place',
    address: { '@type': 'PostalAddress', streetAddress: '4th Floor, Quay House', addressLocality: 'Kochi', addressRegion: 'Kerala', addressCountry: 'India' },
  },
  applicationContact: { '@type': 'ContactPoint', name: 'Meera Nair', jobTitle: 'Talent Lead', email: 'meera.nair@harbourline.example' },
})}</script></head><body></body></html>`;

const metadataPage = `<!doctype html><html><head><meta property="og:title" content="UX Designer">
<meta property="og:site_name" content="Saltbox Travel"></head><body><main><h1>UX Designer</h1>
<p>Location: Goa, India</p><p>We are looking for a UX designer with 2-4 years of experience to improve how people plan group trips.</p>
<p>You know your way around Figma, wireframing and usability testing.</p></main></body></html>`;

export const SAMPLE_LINKS = [
  { label: 'Full details', url: 'https://harbourline.example/careers/senior-product-designer' },
  { label: 'Some details missing', url: 'https://saltbox.example/jobs/ux-designer' },
  { label: 'Site blocks access', url: 'https://private-board.example/job/4471' },
];

const PAGES = {
  [SAMPLE_LINKS[0].url]: jsonLdPage,
  [SAMPLE_LINKS[1].url]: metadataPage,
};

export const samplePageProvider = {
  async fetchPage(url) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    const page = PAGES[url.split(/[?#]/)[0].replace(/\/$/, '')];
    if (page) return page;
    throw Object.assign(new Error('BLOCKED'), { code: 'BLOCKED' });
  },
};
