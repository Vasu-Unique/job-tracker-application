import { SAMPLE_LINKS, samplePageProvider } from './samplePages';

export class ExtractionError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const isSample = (url) => SAMPLE_LINKS.some((s) => url.startsWith(s.url));

/** Asks Trackly's own server for a page. Sample links never leave the browser. */
export const pageProvider = {
  async fetchPage(url) {
    if (isSample(url)) return { url, html: await samplePageProvider.fetchPage(url) };
    // The hosted preview has no server behind it.
    if (import.meta.env.VITE_ROUTER === 'memory') throw new ExtractionError('NOT_CONNECTED');
    let answer;
    try {
      const response = await fetch(`/api/read-posting?url=${encodeURIComponent(url)}`);
      answer = await response.json();
    } catch {
      throw new ExtractionError('NOT_CONNECTED');
    }
    if (answer.error) throw new ExtractionError(answer.error);
    return answer;
  },
};
