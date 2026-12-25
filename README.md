# Trackly

A personal job application tracker. React, Vite, Tailwind CSS, Zustand. Data stays in the browser.

```bash
npm install
npm run dev
```

Needs Node 22 or newer. The link reader runs inside this command, so real job links work straight away. Open the address it prints, usually http://localhost:5173.

| Command | Does |
| --- | --- |
| `npm start` | Builds and opens the finished app with the link reader, at http://localhost:4173 |
| `npm run build` | Production build in `dist` |
| `npm test` | Unit tests for services, store and extraction |
| `npm run test:e2e` | Browser walk through the release checklist. Run `npx playwright install chromium` once, then keep `npm run build && npm run preview` running |

## Reading job links

`server/` opens one public page at a time when you paste a link: Greenhouse, Lever and SmartRecruiters through their open APIs, everything else from the page itself. It never signs in, works around a block or solves a robot check. Details are taken from JobPosting data, the site's own markup, its title and then the text. What a page does not say shows as "Not found".

For sites that refuse, drag **Save to Trackly** from the Add application screen to your bookmarks bar. Clicking it on an open job hands the visible details to Trackly.

## Hosting

`api/read-posting.js` and `vercel.json` make the same reader work on Vercel. Import the project there and deploy. On another host, serve `dist`, send unknown paths to `index.html` and route `/api/read-posting` to `handleReadPosting` in `server/handler.js`.

## Structure

- `server` the link reader, `api` its hosted entry point
- `src/components` shared interface parts: `ui` (primitives), `common`, `forms`, `tables`, `charts`, `layout`
- `src/features` parts that belong to one area, such as `job-extraction` or `followups`
- `src/pages` one file per screen
- `src/services` plain functions: applications, activities, tasks, extraction, storage
- `src/store` Zustand stores
- `src/data` options and sample data

## Connecting real services later

- **Saving to a backend.** Replace `browserStorage` in `src/services/storageService.js`.

See [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for the visual rules.
