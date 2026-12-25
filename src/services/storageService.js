import { z } from 'zod';
import { COLLECTIONS, STATUS } from '@/data/constants';
import { DEFAULT_SETTINGS } from '@/data/mockData';

export const STORAGE_KEY = 'trackly';
export const DATA_VERSION = 1;

const listeners = new Set();
let failed = false;
const report = (next) => {
  if (failed === next) return;
  failed = next;
  listeners.forEach((fn) => fn());
};

/** Lets the UI warn when the browser refuses to save (private mode, quota exceeded). */
export const storageHealth = {
  subscribe: (fn) => (listeners.add(fn), () => listeners.delete(fn)),
  hasFailed: () => failed,
};

/** localStorage adapter for Zustand. Replace this object to persist to an API instead. */
export const browserStorage = {
  getItem(key) {
    let raw = null;
    try {
      raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      // Keep unreadable data aside rather than letting the next save overwrite it.
      try {
        if (raw) window.localStorage.setItem(`${key}-unreadable`, raw);
      } catch { /* storage is unavailable altogether */ }
      report(raw === null);
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      report(false);
    } catch {
      report(true);
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
    } catch { /* nothing to remove */ }
  },
};

/* ---------- Export and import ---------- */

export function buildExport(state) {
  return {
    app: 'trackly',
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    data: Object.fromEntries(COLLECTIONS.map((key) => [key, state[key]])),
  };
}

const text = z.string().catch('');
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optionalDate = dateKey.or(z.literal('')).catch('');
const now = () => new Date().toISOString();
const record = (shape) =>
  z.object({ id: z.string().min(1), createdAt: z.string().catch(now), updatedAt: z.string().catch(now), ...shape });

const recordSchemas = {
  companies: record({ name: z.string().min(1), website: text, location: text, industry: text, notes: text }),
  contacts: record({
    name: z.string().min(1), designation: text, email: text, phone: text, linkedin: text, notes: text, companyId: text,
  }),
  applications: record({
    title: z.string().min(1),
    companyId: z.string().min(1),
    contactId: text,
    status: z.string().refine((s) => s in STATUS),
    statusHistory: z.array(z.object({ from: z.string().nullable(), to: z.string(), at: z.string() })).catch([]),
    skills: z.array(z.string()).catch([]),
    dateApplied: optionalDate,
    url: text, source: text, description: text, employmentType: text, experience: text, city: text, state: text,
    country: text, workMode: text, venue: text, salaryExpectation: text, postedSalary: text, notes: text,
  }),
  activities: record({
    type: z.string(), subject: z.string(), date: dateKey, notes: text, nextAction: text,
    companyId: text, contactId: text, applicationId: text,
  }),
  tasks: record({
    title: z.string().min(1), dueDate: optionalDate, priority: z.enum(['high', 'medium', 'low']).catch('medium'),
    kind: z.enum(['follow_up', 'todo']).catch('todo'), notes: text, applicationId: text,
    completed: z.boolean().catch(false), completedAt: z.string().nullable().catch(null),
  }),
  interviews: record({
    applicationId: z.string().min(1), round: z.string().min(1), date: dateKey, time: text, mode: text,
    interviewer: text, link: text, prepNotes: text,
    outcome: z.enum(['pending', 'passed', 'failed', 'cancelled']).catch('pending'),
  }),
  jobSources: record({ applicationId: z.string().min(1), name: text, url: text }),
};

const settingsSchema = z.object({
  name: text,
  targetRole: text,
  weeklyGoal: z.number().int().min(1).max(100).catch(DEFAULT_SETTINGS.weeklyGoal),
  followUpDays: z.number().int().min(1).max(60).catch(DEFAULT_SETTINGS.followUpDays),
  isSample: z.boolean().catch(false),
}).catch(DEFAULT_SETTINGS);

/**
 * Reads an exported file. Bad records are skipped and counted instead of failing the whole
 * import. Returns { ok, data, settings, counts, skipped } or { ok: false, message }.
 */
export function parseImport(raw) {
  let json;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, message: 'This file is not valid JSON. Choose a file exported from Trackly.' };
  }
  if (json?.app !== 'trackly' || typeof json.data !== 'object' || !json.data) {
    return { ok: false, message: 'This file was not exported from Trackly.' };
  }
  if (json.version > DATA_VERSION) {
    return { ok: false, message: 'This file comes from a newer version of Trackly. Update the app first.' };
  }

  let skipped = 0;
  const data = {};
  for (const key of COLLECTIONS) {
    const rows = Array.isArray(json.data[key]) ? json.data[key] : [];
    const seen = new Set();
    data[key] = rows.flatMap((row) => {
      const result = recordSchemas[key].safeParse(row);
      if (!result.success || seen.has(result.data.id)) {
        skipped += 1;
        return [];
      }
      seen.add(result.data.id);
      return [result.data];
    });
  }

  // An application without its company, or an interview without its application, cannot be shown.
  const keep = (key, test) => {
    const before = data[key].length;
    data[key] = data[key].filter(test);
    skipped += before - data[key].length;
  };
  const ids = (key) => new Set(data[key].map((r) => r.id));
  const companyIds = ids('companies');
  keep('applications', (a) => companyIds.has(a.companyId));
  const applicationIds = ids('applications');
  const contactIds = ids('contacts');
  keep('interviews', (i) => applicationIds.has(i.applicationId));
  keep('jobSources', (s) => applicationIds.has(s.applicationId));
  const relink = (row) => ({
    ...row,
    ...('companyId' in row && !companyIds.has(row.companyId) ? { companyId: '' } : {}),
    ...('contactId' in row && !contactIds.has(row.contactId) ? { contactId: '' } : {}),
    ...('applicationId' in row && !applicationIds.has(row.applicationId) ? { applicationId: '' } : {}),
  });
  for (const key of ['applications', 'contacts', 'activities', 'tasks']) data[key] = data[key].map(relink);

  return {
    ok: true,
    data,
    settings: settingsSchema.parse(json.settings),
    counts: Object.fromEntries(COLLECTIONS.map((key) => [key, data[key].length])),
    skipped,
  };
}

/** Imported records win over existing ones with the same id. */
export const mergeData = (current, incoming) =>
  Object.fromEntries(COLLECTIONS.map((key) => {
    const byId = new Map(current[key].map((r) => [r.id, r]));
    incoming[key].forEach((r) => byId.set(r.id, r));
    return [key, [...byId.values()]];
  }));

const csvCell = (value) => {
  let cell = String(value ?? '');
  // Stop spreadsheet apps from running text that looks like a formula.
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return /[",\n\r]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
};

export const toCsv = (columns, rows) =>
  [columns.map((c) => csvCell(c.label)), ...rows.map((row) => columns.map((c) => csvCell(c.value(row))))]
    .map((cells) => cells.join(','))
    .join('\r\n');

/** Saves a file. Returns false when the browser or host page does not allow it. */
export async function downloadFile(filename, content, type) {
  try {
    if (window.claude?.use) {
      // Hosted preview: files can only be saved through the host page.
      const timeout = new Promise((resolve) => setTimeout(resolve, 4000, null));
      const downloads = await Promise.race([window.claude.use('downloads'), timeout]);
      if (!downloads) return false;
      await downloads.save({ filename, data: content });
      return true;
    }
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}
