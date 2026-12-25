import { pageProvider } from '@/features/job-extraction/pageProvider';
import { pageFromHtml, parsePage, parsePosting } from '@/features/job-extraction/parsePosting';
import { readUrlHints, sourceFromUrl } from '@/features/job-extraction/urlHints';
import { hostOf, parseUrl } from '@/utils/urls';

/**
 * A provider opens a job link: fetchPage(url) => Promise<{ url, html }>, or throws an error
 * with a `code`. Tests swap it with setProvider().
 */
let provider = pageProvider;
export const setProvider = (next) => {
  provider = next;
};

const MESSAGES = {
  BLOCKED: (host) => `${host} doesn't let other apps open this page.`,
  UNREADABLE: (host) => `${host} opened, but the job details only appear in a normal browser.`,
  GONE: () => 'This job is no longer online. It may have been filled or taken down.',
  NOT_FOUND: (host) => `There is no website at ${host}. Check the link.`,
  TIMEOUT: (host) => `${host} took too long to answer. Try again in a moment.`,
  NOT_ALLOWED: () => "This address can't be opened. Use the public link to the job.",
  NOT_A_PAGE: () => 'This link opens a file, not a web page.',
};

/**
 * Returns { outcome, fields, message }.
 *   'found'       the page was read
 *   'partial'     no reader here, so only details in the link itself are known
 *   'blocked'     the page could not be read; the message says why
 *   'invalid'     not a web address
 * `fields` holds only values that were actually read. Nothing is guessed.
 */
export async function extractFromUrl(input) {
  const url = parseUrl(input);
  if (!url) return { outcome: 'invalid', fields: {}, message: 'Enter a full web address, such as https://company.com/careers/role.' };

  const base = { url: url.href, source: sourceFromUrl(url) };
  const hints = readUrlHints(url);
  const failed = (code) => ({
    outcome: 'blocked', code, fields: { ...base, ...hints },
    message: (MESSAGES[code] ?? ((host) => `${host} couldn't be opened just now.`))(hostOf(url.href)),
  });
  try {
    const page = await provider.fetchPage(url.href);
    const found = parsePage(pageFromHtml(page.html, page.url));
    // Without a title or a description this was not a job, or the page needs a real browser.
    if (!found.title || !(found.description?.length > 120)) return failed('UNREADABLE');
    return { outcome: 'found', fields: { ...base, ...hints, ...found } };
  } catch (error) {
    if (error.code !== 'NOT_CONNECTED') return failed(error.code);
    return { outcome: 'partial', fields: { ...base, ...hints }, message: "The link reader isn't running here, so only what the link itself says is filled in." };
  }
}

/** Reads a page handed over by the capture bookmark. */
export function extractFromCapture(page) {
  const url = parseUrl(page.url);
  return {
    outcome: 'found',
    fields: { ...(url ? { url: url.href, source: sourceFromUrl(url), ...readUrlHints(url) } : {}), ...parsePage(page) },
  };
}

/** Reads a job description or page source that the user pasted. */
export const extractFromText = (text, input = '') => {
  const url = parseUrl(input);
  return {
    outcome: 'found',
    fields: { ...(url ? { url: url.href, source: sourceFromUrl(url), ...readUrlHints(url) } : {}), ...parsePosting(text, url?.href) },
  };
};
