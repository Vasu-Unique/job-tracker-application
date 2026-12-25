import { handleReadPosting } from './handler.js';

/** Runs the link reader inside `npm run dev` and `npm start`, so no hosting is needed. */
export function linkReader() {
  const mount = ({ middlewares }) => { middlewares.use('/api/read-posting', handleReadPosting); };
  return { name: 'trackly-link-reader', configureServer: mount, configurePreviewServer: mount };
}
