import { beforeEach, describe, expect, it } from 'vitest';
import { buildSampleData, emptyData } from '@/data/mockData';
import {
  dashboardStats, filterRows, findDuplicate, funnel, sortRows, toRows, weeklyApplications,
} from '@/services/applicationService';
import { buildTimeline } from '@/services/activityService';
import { extractFromText, extractFromUrl, setProvider } from '@/services/extractionService';
import { buildExport, parseImport, toCsv } from '@/services/storageService';
import { groupTasks } from '@/services/taskService';
import { useJobStore } from '@/store/useJobStore';
import { pageProvider } from '@/features/job-extraction/pageProvider';
import { SAMPLE_LINKS } from '@/features/job-extraction/samplePages';
import { shiftDays, todayKey } from '@/utils/dates';
import { parseUrl, safeHref, urlKey } from '@/utils/urls';

const store = () => useJobStore.getState();
const newJob = (extra = {}) => ({
  title: 'Designer', companyName: 'Acme', url: 'https://acme.example/jobs/1', source: 'Company website',
  status: 'applied', dateApplied: todayKey(), skills: [], description: '', employmentType: '', experience: '',
  city: '', state: '', country: '', workMode: '', venue: '', salaryExpectation: '', followUpDate: '',
  recruiterName: '', recruiterDesignation: '', recruiterEmail: '', recruiterPhone: '', recruiterLinkedin: '', ...extra,
});

describe('urls', () => {
  it('treats the same posting shared two ways as equal', () => {
    expect(urlKey('https://www.linkedin.com/jobs/view/ux-designer-at-acme-123?trk=x')).toBe(urlKey('linkedin.com/jobs/search/?currentJobId=123'));
    expect(urlKey('https://acme.com/jobs/1/?utm_source=a')).toBe(urlKey('http://acme.com/jobs/1'));
    expect(urlKey('https://acme.com/jobs?id=1')).not.toBe(urlKey('https://acme.com/jobs?id=2'));
  });
  it('rejects text and unsafe protocols', () => {
    expect(parseUrl('not a url')).toBeNull();
    expect(parseUrl('designer')).toBeNull();
    expect(safeHref('javascript:alert(1)')).toBeNull();
  });
});

describe('extraction', () => {
  beforeEach(() => setProvider({
    fetchPage: async (url) => {
      if (SAMPLE_LINKS.some((s) => s.url === url)) return pageProvider.fetchPage(url);
      throw Object.assign(new Error(), { code: 'NOT_CONNECTED' });
    },
  }));
  it('reads structured data', async () => {
    const { outcome, fields } = await extractFromUrl(SAMPLE_LINKS[0].url);
    expect(outcome).toBe('found');
    expect(fields).toMatchObject({
      title: 'Senior Product Designer', companyName: 'Harbourline', city: 'Kochi', country: 'India',
      employmentType: 'Full-time', experience: '5+ years', workMode: 'Hybrid', recruiterName: 'Meera Nair',
    });
    expect(fields.recruiterPhone).toBeUndefined();
  });
  it('falls back to metadata and text, leaving gaps empty', async () => {
    const { fields } = await extractFromUrl(SAMPLE_LINKS[1].url);
    expect(fields).toMatchObject({ title: 'UX Designer', companyName: 'Saltbox Travel', city: 'Goa', experience: '2-4 years' });
    expect(fields.recruiterName).toBeUndefined();
    expect(fields.workMode).toBeUndefined();
  });
  it('reports a blocked site', async () => {
    expect((await extractFromUrl(SAMPLE_LINKS[2].url)).outcome).toBe('blocked');
  });
  it('only uses what an unknown link itself says', async () => {
    const result = await extractFromUrl('https://www.linkedin.com/jobs/view/product-designer-at-acme-labs-998877');
    expect(result.outcome).toBe('partial');
    expect(result.fields).toMatchObject({ title: 'Product Designer', companyName: 'Acme Labs', source: 'LinkedIn' });
    expect(Object.keys((await extractFromUrl('https://careers.acme.com/job/12')).fields).sort()).toEqual(['source', 'url']);
  });
  it('reads a pasted description without guessing', () => {
    const { fields } = extractFromText('Job title: UI Designer\nCompany: Acme\nLocation: Chennai, Tamil Nadu, India\nMinimum 3 years with Figma and JavaScript. Remote or hybrid.\nContact: hr@acme.example');
    expect(fields).toMatchObject({ title: 'UI Designer', companyName: 'Acme', city: 'Chennai', state: 'Tamil Nadu', country: 'India', experience: '3+ years', recruiterEmail: 'hr@acme.example' });
    expect(fields.skills).toEqual(['Figma', 'JavaScript']);
    expect(fields.workMode).toBeUndefined();
  });
});

describe('store', () => {
  beforeEach(() => useJobStore.setState({ ...emptyData() }));

  it('creates an application with its company, contact and follow-up, reusing the company', () => {
    store().createApplication(newJob({ recruiterName: 'Asha', followUpDate: todayKey() }));
    store().createApplication(newJob({ title: 'Lead Designer', companyName: ' acme ', url: '' }));
    expect(store().companies).toHaveLength(1);
    expect(store().contacts[0]).toMatchObject({ name: 'Asha', companyId: store().companies[0].id });
    expect(store().tasks[0].kind).toBe('follow_up');
    expect(store().jobSources).toHaveLength(2);
  });
  it('warns about the same link, then the same role', () => {
    store().createApplication(newJob());
    expect(findDuplicate(store(), { url: 'acme.example/jobs/1?utm_source=x' }).reason).toBe('url');
    expect(findDuplicate(store(), { url: '', title: 'designer', companyName: 'ACME' }).reason).toBe('role');
    expect(findDuplicate(store(), { url: 'acme.example/jobs/2', title: 'Other', companyName: 'Acme' })).toBeNull();
  });
  it('records status changes and the applied date', () => {
    const { id } = store().createApplication(newJob({ status: 'interested', dateApplied: '' }));
    store().setStatus(id, 'applied');
    expect(store().applications[0]).toMatchObject({ status: 'applied', dateApplied: todayKey() });
    expect(buildTimeline(store().applications[0], store())).toHaveLength(2);
  });
  it('removes dependants and restores them on undo without losing newer work', () => {
    const { id } = store().createApplication(newJob({ followUpDate: todayKey() }));
    const undo = store().remove('applications', id);
    expect(store().tasks).toHaveLength(0);
    store().add('tasks', { title: 'Later', completed: false });
    undo();
    expect(store().applications).toHaveLength(1);
    expect(store().tasks.map((t) => t.title).sort()).toEqual(['Follow up with Acme', 'Later']);
  });
  it('relinks a contact on undo and keeps later edits', () => {
    const { id } = store().createApplication(newJob({ recruiterName: 'Asha' }));
    const undo = store().remove('contacts', store().contacts[0].id);
    expect(store().applications[0].contactId).toBe('');
    store().setStatus(id, 'interview');
    undo();
    expect(store().applications[0].contactId).toBe(store().contacts[0].id);
    expect(store().applications[0].status).toBe('interview');
  });
  it('creates a follow-up from an activity with a next action date', () => {
    store().addActivity({ type: 'email', subject: 'Hi', date: todayKey(), nextAction: 'Reply', nextActionDate: todayKey(), applicationId: '' });
    expect(store().tasks[0].title).toBe('Reply');
    expect(store().activities[0]).not.toHaveProperty('nextActionDate');
  });
});

describe('views over data', () => {
  const data = buildSampleData();
  const rows = toRows(data);

  it('filters and sorts with empty values last', () => {
    expect(filterRows(rows, { query: 'northlane senior' })).toHaveLength(1);
    expect(filterRows(rows, { status: 'active' }).every((r) => !['rejected', 'on_hold', 'withdrawn'].includes(r.status))).toBe(true);
    for (const dir of ['asc', 'desc']) expect(sortRows(rows, 'dateApplied', dir).at(-1).dateApplied).toBe('');
  });
  it('counts a rejected application in the funnel steps it reached', () => {
    const steps = funnel(data.applications);
    expect(steps[0].count).toBe(10);
    expect(steps.find((s) => s.value === 'interview').count).toBe(3);
    steps.slice(1).forEach((s, i) => expect(s.count).toBeLessThanOrEqual(steps[i].count));
  });
  it('computes dashboard numbers', () => {
    expect(dashboardStats(data)).toMatchObject({ total: 12, active: 9, offers: 1, due: 3, overdue: 1, upcomingInterviews: 3 });
    expect(weeklyApplications(data.applications)).toHaveLength(8);
  });
  it('groups tasks by due date', () => {
    const groups = groupTasks([{ id: 1, dueDate: shiftDays(todayKey(), -1) }, { id: 2, dueDate: todayKey() }, { id: 3, dueDate: '' }]);
    expect([groups.overdue.length, groups.today.length, groups.unscheduled.length]).toEqual([1, 1, 1]);
  });
});

describe('export and import', () => {
  const file = () => buildExport({ ...buildSampleData(), settings: { name: 'T', weeklyGoal: 7 } });

  it('round-trips every record', () => {
    const result = parseImport(JSON.stringify(file()));
    expect(result).toMatchObject({ ok: true, skipped: 0 });
    expect(result.data).toEqual(buildSampleData());
    expect(result.settings.weeklyGoal).toBe(7);
  });
  it('skips broken records and rejects foreign files', () => {
    const broken = file();
    broken.data.applications[0].status = 'nope';
    const result = parseImport(JSON.stringify(broken));
    expect(result.counts.applications).toBe(11);
    expect(result.data.interviews.some((i) => i.applicationId === 'a1')).toBe(false);
    expect(parseImport('{').ok).toBe(false);
    expect(parseImport('{"a":1}').ok).toBe(false);
  });
  it('escapes CSV cells', () => {
    expect(toCsv([{ label: 'A', value: (r) => r }], ['x,"y"', '=1+1'])).toBe('A\r\n"x,""y"""\r\n\'=1+1');
  });
});
