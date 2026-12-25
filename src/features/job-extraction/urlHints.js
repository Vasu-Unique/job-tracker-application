import { titleCase } from '@/utils/text';

export function sourceFromUrl(url) {
  const host = url.hostname.toLowerCase();
  if (/(^|\.)linkedin\.com$/.test(host)) return 'LinkedIn';
  if (/(^|\.)naukri\.com$/.test(host)) return 'Naukri';
  if (/(^|\.)indeed\.[a-z.]+$/.test(host)) return 'Indeed';
  return 'Company website';
}

/** Details written in the link itself. Only patterns with one clear reading are used. */
export function readUrlHints(url) {
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  const hints = {};

  const linkedin = url.pathname.match(/\/jobs\/view\/(.+)-at-(.+)-\d+\/?$/);
  if (/(^|\.)linkedin\.com$/.test(host) && linkedin) {
    hints.title = titleCase(decodeURIComponent(linkedin[1]));
    hints.companyName = titleCase(decodeURIComponent(linkedin[2]));
  }
  if (/(^|\.)naukri\.com$/.test(host)) {
    const years = url.pathname.match(/-(\d{1,2})-to-(\d{1,2})-years/);
    if (years) hints.experience = `${years[1]}-${years[2]} years`;
  }
  // Hosted career pages put the company first: jobs.lever.co/acme/...
  if (/(^|\.)(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com)$/.test(host) && parts.length > 1 && !/^(embed|j)$/.test(parts[0])) {
    hints.companyName = titleCase(decodeURIComponent(parts[0]));
  }
  return hints;
}
