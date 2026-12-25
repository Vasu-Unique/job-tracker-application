/* Walks the first-release checklist in a real browser. Run `npm run build && npm run preview`, then `npm run test:e2e`. */
import { chromium } from 'playwright';
import assert from 'node:assert';
import fs from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.setDefaultTimeout(6000);
const problems = [];
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
page.on('pageerror', (e) => problems.push(String(e)));

let failures = 0;
// ONLY='board|export' runs matching steps alone, for the ones that start from sample data.
const only = process.env.ONLY && new RegExp(process.env.ONLY);
const step = async (name, run) => {
  if (only && !only.test(name)) return;
  try {
    await run();
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}: ${error.message.split('\n').slice(0, 4).join(' | ')}`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/fail-${failures}.png` });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
  }
};
const go = (path) => page.goto(BASE + path);
const see = (text, options) => page.getByText(text, options).first().waitFor();
const button = (name, root = page) => root.getByRole('button', { name, exact: true });
const choose = async (label, option, root = page) => {
  await root.getByLabel(label, { exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};
const expect = (condition, message) => { if (!condition) throw new Error(message); };
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('trackly')).state);

await step('dashboard shows sample numbers', async () => {
  await go('/');
  await see('Total applications');
  await page.getByRole('link', { name: /Total applications 12/ }).waitFor();
});

await step('link: preview, not-found marks, edit, save', async () => {
  await go('/applications/new');
  await button('Some details missing').click();
  await see('Check the details');
  await see('Not found');
  expect(await page.getByLabel(/^Job title/).inputValue() === 'UX Designer', 'title not filled');
  await page.getByLabel(/^City/).fill('Panaji');
  await button('Confirm and save').first().click();
  await see('Application saved');
  await page.getByRole('heading', { name: 'UX Designer' }).waitFor();
  await see('Panaji');
});

await step('duplicate link warns before reading', async () => {
  await go('/applications/new');
  await button('Some details missing').click();
  await see('You already track this link');
});

await step('blocked site falls back to pasted text', async () => {
  await go('/applications/new');
  await button('Site blocks access').click();
  await see("This page can't be read");
  await button('Paste job description').first().click();
  await page.getByLabel('Job description').fill('Job title: Visual Designer\nCompany: Quietwork\n3+ years with Figma. Fully remote.');
  await button('Pick out details').click();
  await see('Check the details');
  expect(await page.getByLabel(/^Company name/).inputValue() === 'Quietwork', 'company not read');
  expect((await page.getByLabel('Job posting link').inputValue()).includes('private-board'), 'link lost');
});

await step('pasted link is read by the server and fills the form', async () => {
  // The real endpoint answers; only the outside website is replaced.
  const posting = { '@type': 'JobPosting', title: 'Reader Designer', hiringOrganization: { name: 'Pagewell', url: 'https://pagewell.example' }, employmentType: 'FULL_TIME', description: `<p>${'Shape the product with research and Figma prototypes. '.repeat(5)}</p>`, jobLocation: { address: { addressLocality: 'Kochi', addressCountry: 'IN' } } };
  await page.route('**/api/read-posting?*', (route) => route.fulfill({ json: { url: 'https://pagewell.example/jobs/1', html: `<script type="application/ld+json">${JSON.stringify(posting)}</script>` } }));
  await go('/applications/new');
  await page.getByLabel('Job posting link').evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text', 'https://pagewell.example/jobs/1');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await see('Check the details');
  expect(await page.getByLabel(/^Company name/).inputValue() === 'Pagewell', 'company not filled');
  expect(await page.getByLabel(/^Country/).inputValue() === 'India', 'country not filled');
  await page.unroute('**/api/read-posting?*');
});

await step('server refuses private addresses and other sites', async () => {
  const ask = (url) => page.evaluate((u) => fetch(`/api/read-posting?url=${encodeURIComponent(u)}`).then((r) => r.json()), url);
  for (const url of ['http://127.0.0.1:4173/', 'http://localhost/', 'http://169.254.169.254/latest', 'file:///etc/passwd']) {
    expect((await ask(url)).error === 'NOT_ALLOWED', `${url} was not refused`);
  }
  expect((await context.request.get(`${BASE}/api/read-posting?url=https://example.com`)).status() === 403, 'other callers allowed');
});

await step('capture bookmark hands over the job on screen', async () => {
  await go('/applications/new');
  const bookmark = await page.getByRole('link', { name: 'Save to Trackly' }).getAttribute('href');
  const site = await context.newPage();
  await site.route('https://www.linkedin.com/**', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    headers: { 'content-security-policy': "script-src 'none'", 'cross-origin-opener-policy': 'same-origin' },
    body: `<title>(2) Capture Designer | Clearwater | LinkedIn</title><main><p>Capture Designer</p><h2>Meet the hiring team</h2><p>Asha K</p><p>Talent Lead</p><h2>About the job</h2><p>${'Lead design for a small team. '.repeat(8)}</p></main>`,
  }));
  await site.goto('https://www.linkedin.com/jobs/view/991');
  const [opened] = await Promise.all([context.waitForEvent('page'), site.evaluate(decodeURIComponent(bookmark.slice('javascript:'.length)))]);
  await opened.getByText('Check the details').waitFor();
  expect(await opened.getByLabel(/^Job title/).inputValue() === 'Capture Designer', 'title not captured');
  expect(await opened.getByLabel(/^Company name/).inputValue() === 'Clearwater', 'company not captured');
  expect(await opened.getByLabel('Name', { exact: true }).inputValue() === 'Asha K', 'recruiter not captured');
  expect(!opened.url().includes('#capture'), 'capture left in the address');
  if (SHOTS) await opened.screenshot({ path: `${SHOTS}/capture.png` });
  await opened.close();
  await site.close();
});

await step('invalid link is explained', async () => {
  await go('/applications/new');
  await page.getByLabel('Job posting link').fill('hello there');
  await button('Get details').click();
  await see(/Enter a full web address/);
});

let id;
await step('manual entry validates, warns on same role, saves', async () => {
  await go('/applications/new');
  await page.getByRole('button', { name: /Enter manually/ }).click();
  await button('Confirm and save').first().click();
  await see('Enter the job title.');
  await page.getByLabel(/^Job title/).fill('UX Designer');
  await page.getByLabel(/^Company name/).fill('Merid');
  await page.getByRole('option', { name: 'Meridian Health' }).click();
  await see('You already track this role at this company.');
  await page.getByLabel(/^Job title/).fill('Staff Designer');
  await page.getByLabel('Required skills').fill('Figma,Research,');
  await page.getByLabel('Name', { exact: true }).fill('Kavya Pillai');
  await button('Confirm and save').first().click();
  await page.getByRole('heading', { name: 'Staff Designer' }).waitFor();
  id = page.url().split('/').pop();
  const s = await stored();
  expect(s.companies.filter((c) => c.name === 'Meridian Health').length === 1, 'company duplicated');
  await see('Kavya Pillai');
});

await step('edit application', async () => {
  await page.getByRole('link', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Your salary expectation').fill('₹30 LPA');
  await choose('Current status', 'Interview');
  await button('Save changes').first().click();
  await see('₹30 LPA');
  await page.getByRole('button', { name: /Status: Interview/ }).waitFor();
});

await step('status menu with undo', async () => {
  await page.getByRole('button', { name: /Status: Interview/ }).click();
  await page.getByRole('menuitem', { name: 'Offer' }).click();
  await page.getByRole('button', { name: /Status: Offer/ }).waitFor();
  await button('Undo').last().click();
  await page.getByRole('button', { name: /Status: Interview/ }).waitFor();
});

await step('email and LinkedIn activity, with follow-up', async () => {
  for (const [type, subject] of [['Email', 'Sent portfolio'], ['LinkedIn', 'Messaged Kavya']]) {
    await button('Add activity').first().click();
    const dialog = page.getByRole('dialog');
    await choose('Type', type, dialog);
    await dialog.getByLabel(/^Subject/).fill(subject);
    if (type === 'Email') {
      await dialog.getByLabel('Next action').fill('Check reply');
      const soon = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      await dialog.getByLabel('Do it by').fill(soon);
    }
    await button('Add activity', dialog).click();
    await dialog.waitFor({ state: 'detached' });
  }
  await page.getByRole('tab', { name: /Communication/ }).click();
  await see('Sent portfolio');
  await see('Messaged Kavya');
  const s = await stored();
  expect(s.activities.at(-1).applicationId === id && s.activities.at(-1).companyId, 'not linked');
  expect(s.tasks.some((t) => t.title === 'Check reply' && t.applicationId === id), 'follow-up missing');
});

await step('interview rounds', async () => {
  for (const round of ['HR screening', 'Technical interview']) {
    await button('Add interview').first().click();
    const dialog = page.getByRole('dialog');
    await choose(/^Round/, round, dialog).catch(async () => { throw new Error('round select'); });
    await button('Add interview', dialog).click();
    await dialog.waitFor({ state: 'detached' });
  }
  await page.getByRole('tab', { name: /Interviews/ }).click();
  await page.getByRole('button', { name: /Outcome: Scheduled/ }).first().click();
  await page.getByRole('menuitem', { name: 'Moved forward' }).click();
  await page.getByRole('button', { name: /Outcome: Moved forward/ }).waitFor();
});

await step('notes save and timeline is complete', async () => {
  await page.getByRole('tab', { name: 'Notes' }).click();
  await page.locator('#notes').fill('Ask about the team');
  await page.getByRole('tab', { name: 'Timeline' }).click();
  await see('Moved to Interview');
  await see('Sent portfolio');
  await page.reload();
  await page.getByRole('tab', { name: 'Notes' }).click();
  expect(await page.locator('#notes').inputValue() === 'Ask about the team', 'note lost');
});

await step('tasks: add, complete, reschedule, calendar', async () => {
  await go('/tasks');
  await button('Add task').first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Task/).fill('Polish case study');
  await button('Add task', dialog).click();
  await page.getByRole('checkbox', { name: 'Complete: Polish case study' }).first().click();
  await see('Task completed');
  expect((await stored()).tasks.find((t) => t.title === 'Polish case study').completed, 'not completed');
  await button('Actions for Send portfolio to Rohit').first().click();
  await page.getByRole('menuitem', { name: 'In 3 days' }).click();
  await see(/^Moved to/);
  await button('Calendar').click();
  await page.getByRole('button', { name: /, \d+ items?$/ }).first().click();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/calendar.png` });
});

await step('list: search, filter, sort', async () => {
  await go('/applications');
  await page.getByLabel('Search applications').fill('northlane');
  await see('2 of 14');
  await button('Clear filters').click();
  await choose('Filter by status', 'Offer');
  await see('1 of 14');
  await page.reload();
  await see('1 of 14');
  await button('Clear filters').click();
  await button('Company').click();
  await page.locator('th[aria-sort=ascending]').waitFor();
});

await step('board: drag to another status', async () => {
  await go('/applications?view=board');
  const card = page.getByRole('group', { name: 'Design Engineer at Fieldnote' });
  const from = await card.boundingBox();
  const target = await page.getByRole('heading', { name: /^Assessment/ }).boundingBox();
  await page.mouse.move(from.x + 40, from.y + 80);
  await page.mouse.down();
  await page.mouse.move(target.x + 60, target.y + 60, { steps: 12 });
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/drag.png` });
  await page.mouse.up();
  await see('Moved to Assessment');
  expect((await stored()).applications.find((a) => a.id === 'a6').status === 'assessment', 'status unchanged');
});

await step('companies and contacts: create, open, protect', async () => {
  await go('/companies');
  await button('Add company').click();
  let dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Company name/).fill('ledgerly');
  await button('Add company', dialog).click();
  await see('You already have a company with this name.');
  await dialog.getByLabel(/^Company name/).fill('Open Tide');
  await button('Add company', dialog).click();
  await button('Ledgerly').click();
  await page.getByRole('dialog').getByText('Farah Khan').first().waitFor();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/drawer.png` });
  await button('Delete', page.getByRole('dialog')).click();
  await see('Ledgerly is in use');
  await button('Close').last().click();
  await go('/contacts');
  await button('Add contact').click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^Name/).fill('Imran Ali');
  await dialog.getByLabel('Email address').fill('nope');
  await button('Add contact', dialog).click();
  await see(/Enter an email address/);
  await dialog.getByLabel('Email address').fill('imran@opentide.example');
  await choose('Company', 'Open Tide', dialog);
  await button('Add contact', dialog).click();
  await button('Imran Ali').waitFor();
});

await step('closing a changed form asks first', async () => {
  await button('Add contact').click();
  await page.getByRole('dialog').getByLabel(/^Name/).fill('X');
  await page.keyboard.press('Escape');
  await see('Discard your changes?');
  await button('Discard').click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
});

await step('activities are newest first', async () => {
  await go('/activities');
  const dates = await page.evaluate(() => JSON.parse(localStorage.trackly).state.activities.map((a) => a.date).sort().reverse()[0]);
  expect(dates, 'no activities');
  expect((await page.locator('main h2').first().innerText()).startsWith('Today'), 'first group is not today');
});

await step('delete application and undo', async () => {
  await go(`/applications/${id}`);
  await button('More actions').click();
  await page.getByRole('menuitem', { name: 'Delete application' }).click();
  await see(/This also deletes/);
  await button('Delete application').click();
  await see('Application deleted');
  expect(!(await stored()).applications.some((a) => a.id === id), 'still there');
  await button('Undo').last().click();
  await page.waitForTimeout(100);
  const s = await stored();
  expect(s.applications.some((a) => a.id === id) && s.interviews.some((i) => i.applicationId === id), 'undo incomplete');
});

await step('dashboard updated', async () => {
  await go('/');
  await page.getByRole('link', { name: /Total applications 14/ }).waitFor();
});

await step('export, clear, import', async () => {
  await go('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), button('Export data').click()]);
  const file = '/tmp/trackly-export.json';
  await download.saveAs(file);
  const before = JSON.parse(fs.readFileSync(file)).data;
  await button('Delete all data').click();
  await button('Delete everything').click();
  await see('All data deleted');
  expect((await stored()).applications.length === 0, 'not cleared');
  await page.setInputFiles('input[type=file]', file);
  await button('Replace').click();
  await see('Import finished');
  assert.deepStrictEqual((await stored()).applications, before.applications);
  await page.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nope') });
  await see(/not valid JSON/);
});

await step('search with keyboard', async () => {
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: 'Search everything' }).fill('staff');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Staff Designer' }).waitFor();
});

await step('empty workspace on every page', async () => {
  await go('/settings');
  await button('Delete all data').click();
  await button('Delete everything').click();
  for (const path of ['/', '/applications', '/companies', '/contacts', '/activities', '/tasks', '/interviews', '/nowhere']) {
    await go(path);
    await page.locator('main h1, main p').first().waitFor();
    expect(!(await page.getByText("couldn't be shown").count()), `${path} crashed`);
  }
});

await step('no sideways scroll at phone, tablet and laptop widths', async () => {
  await go('/');
  await page.evaluate(() => localStorage.clear());
  const paths = ['/', '/applications', '/applications?view=board', '/applications/new', '/applications/a1', '/applications/a1/edit', '/applications/a1?tab=timeline', '/companies', '/contacts', '/activities', '/tasks', '/interviews', '/settings'];
  for (const [width, height] of [[360, 740], [768, 1024], [1100, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const path of paths) {
      await go(path);
      await page.locator('main h1').first().waitFor();
      const over = await page.evaluate(() => {
        const main = document.querySelector('main');
        return Math.max(document.documentElement.scrollWidth - innerWidth, main.scrollWidth - main.clientWidth);
      });
      if (over > 0) throw new Error(`${path} at ${width}px is ${over}px too wide`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}${path.replace(/\W+/g, '-')}.png` });
    }
  }
});

console.log(problems.length ? `Console problems:\n${[...new Set(problems)].join('\n')}` : 'Console clean');
await browser.close();
process.exitCode = failures ? 1 : 0;
