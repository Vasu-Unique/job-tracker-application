import { ReadError, fetchPage } from './fetchPage.js';
import { boardFor, embeddedGreenhouse, postingScript } from './jobBoards.js';

/** Search pages and app links point at a job without being its page. */
export function canonicalJobUrl(input) {
  const url = new URL(input);
  if (/(^|\.)linkedin\.com$/.test(url.hostname)) {
    const id = url.searchParams.get('currentJobId') ?? url.pathname.match(/\/jobs\/view\/(?:.*-)?(\d+)/)?.[1];
    if (/^\d+$/.test(id ?? '')) return new URL(`https://www.linkedin.com/jobs/view/${id}`);
  }
  if (/(^|\.)indeed\.[a-z.]+$/.test(url.hostname)) {
    const id = url.searchParams.get('jk') ?? url.searchParams.get('vjk');
    if (/^[\da-f]+$/i.test(id ?? '')) return new URL(`https://${url.hostname}/viewjob?jk=${id}`);
  }
  if (/^jobs\.(eu\.)?lever\.co$|^jobs\.ashbyhq\.com$/.test(url.hostname)) url.pathname = url.pathname.replace(/\/(apply|application)\/?$/, '');
  return url;
}

const WALL = /just a moment|access denied|attention required|security (check|verification)|are you a (human|robot)|verify you are|captcha|request blocked|^(sign in|log ?in|sign up|join linkedin|linkedin login)/i;

/** Some sites answer with a sign-in or robot check in place of the job. */
export const isWall = (html, finalUrl) =>
  WALL.test(html.match(/<title[^>]*>([^<]*)/i)?.[1].trim() ?? '') || /\/(authwall|login|signin|checkpoint|captcha)([/?]|$)/i.test(finalUrl);

/** Drops code and styling, which the parser never uses, and keeps structured data. */
export const slim = (html) => html
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(style|svg|noscript|iframe)\b[\s\S]*?<\/\1>/gi, '')
  .replace(/<script\b(?![^>]*application\/ld\+json)[\s\S]*?<\/script>/gi, '');

/** Reads one public job posting. Returns { url, html }. */
export async function readPosting(input, fetcher = fetchPage) {
  const url = canonicalJobUrl(input);
  const fromBoard = async (board) => postingScript(board.toPosting(JSON.parse((await fetcher(board.api, 'application/json')).text)));

  const board = boardFor(url);
  let structured = '';
  if (board) {
    try {
      structured = await fromBoard(board);
      if (!board.needsPage) return { url: url.href, html: structured };
    } catch (error) {
      if (error.code === 'GONE') throw error;
      // Any other trouble with the API: the page itself may still work.
    }
  }

  let page;
  try {
    page = await fetcher(url.href);
  } catch (error) {
    if (structured) return { url: url.href, html: structured };
    throw error;
  }
  if (isWall(page.text, page.url)) {
    if (structured) return { url: url.href, html: structured };
    throw new ReadError('BLOCKED');
  }
  if (!structured) {
    const embedded = embeddedGreenhouse(url, page.text);
    if (embedded) structured = await fromBoard(boardFor(embedded)).catch(() => '');
  }
  return { url: page.url, html: structured + slim(page.text) };
}
