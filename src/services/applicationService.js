import { STATUS } from '@/data/constants';
import { recentWeeks, todayKey, weekKeyOf } from '@/utils/dates';
import { locationOf, normalise } from '@/utils/text';
import { urlKey } from '@/utils/urls';

/* Pure functions over plain data. No React, no storage. */

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const stampNew = (values) => {
  const at = new Date().toISOString();
  return { id: newId(), ...values, createdAt: at, updatedAt: at };
};
export const stampUpdate = (record, patch) => ({ ...record, ...patch, updatedAt: new Date().toISOString() });

/** Moves an application to a status, recording the change and the applied date when it first applies. */
export function withStatus(application, status) {
  if (application.status === status) return application;
  const hasApplied = STATUS[status].stage >= 1;
  return stampUpdate(application, {
    status,
    dateApplied: application.dateApplied || (hasApplied ? todayKey() : ''),
    statusHistory: [
      ...application.statusHistory,
      { from: application.status, to: status, at: new Date().toISOString() },
    ],
  });
}

/**
 * The pipeline step an application counts towards. Open applications count where they are now,
 * so moving one back corrects the numbers. Closed ones count the furthest step they reached.
 */
export function furthestStage({ status, dateApplied, statusHistory }) {
  if (!STATUS[status].closed) return STATUS[status].stage;
  return Math.max(dateApplied ? 1 : 0, ...statusHistory.map((h) => STATUS[h.to]?.stage ?? 0));
}

/** Finds an existing application for the same posting, or for the same role at the same company. */
export function findDuplicate(state, { url, title, companyName, excludeId }) {
  const others = state.applications.filter((a) => a.id !== excludeId);
  const key = urlKey(url);
  if (key) {
    const viaSource = new Set(state.jobSources.filter((s) => urlKey(s.url) === key).map((s) => s.applicationId));
    const match = others.find((a) => urlKey(a.url) === key || viaSource.has(a.id));
    if (match) return { application: match, reason: 'url' };
  }
  const name = normalise(companyName);
  const role = normalise(title);
  if (name && role) {
    const ids = new Set(state.companies.filter((c) => normalise(c.name) === name).map((c) => c.id));
    const match = others.find((a) => ids.has(a.companyId) && normalise(a.title) === role);
    if (match) return { application: match, reason: 'role' };
  }
  return null;
}

/** The earliest open follow-up decides an application's next follow-up date. */
export function nextFollowUps(tasks) {
  const map = new Map();
  for (const task of tasks) {
    if (task.completed || !task.dueDate || !task.applicationId || task.kind !== 'follow_up') continue;
    const current = map.get(task.applicationId);
    if (!current || task.dueDate < current.dueDate) map.set(task.applicationId, task);
  }
  return map;
}

/** Joins each application with its company, contact and next follow-up for display. */
export function toRows({ applications, companies, contacts, tasks }) {
  const companyById = new Map(companies.map((c) => [c.id, c]));
  const contactById = new Map(contacts.map((c) => [c.id, c]));
  const followUps = nextFollowUps(tasks);
  return applications.map((a) => ({
    ...a,
    company: companyById.get(a.companyId),
    companyName: companyById.get(a.companyId)?.name ?? '',
    contact: contactById.get(a.contactId),
    location: locationOf(a),
    followUp: followUps.get(a.id),
  }));
}

const STATUS_ORDER = Object.fromEntries(Object.keys(STATUS).map((key, i) => [key, i]));
const SORT_VALUES = {
  company: (r) => normalise(r.companyName),
  title: (r) => normalise(r.title),
  location: (r) => normalise(r.location || r.workMode),
  source: (r) => normalise(r.source),
  dateApplied: (r) => r.dateApplied,
  status: (r) => STATUS_ORDER[r.status],
  followUp: (r) => r.followUp?.dueDate ?? '',
  updatedAt: (r) => r.updatedAt,
};

/** Empty values always sort last, whichever direction is chosen. */
export function sortRows(rows, key = 'updatedAt', direction = 'desc') {
  const valueOf = SORT_VALUES[key] ?? SORT_VALUES.updatedAt;
  const sign = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = valueOf(a);
    const y = valueOf(b);
    if (x === y) return 0;
    if (x === '') return 1;
    if (y === '') return -1;
    return x < y ? -sign : sign;
  });
}

export function filterRows(rows, { query = '', status = '', source = '', workMode = '' } = {}) {
  const words = normalise(query).split(' ').filter(Boolean);
  return rows.filter((r) => {
    if (status === 'active' ? STATUS[r.status].closed : status && r.status !== status) return false;
    if (source && r.source !== source) return false;
    if (workMode && r.workMode !== workMode) return false;
    const haystack = normalise([r.title, r.companyName, r.location, r.source, r.contact?.name, ...r.skills].join(' '));
    return words.every((w) => haystack.includes(w));
  });
}

/* ---------- Dashboard numbers ---------- */

export function dashboardStats({ applications, interviews, tasks }) {
  const today = todayKey();
  const open = tasks.filter((t) => !t.completed && t.dueDate);
  return {
    total: applications.length,
    active: applications.filter((a) => !STATUS[a.status].closed).length,
    interviews: interviews.filter((i) => i.outcome !== 'cancelled').length,
    upcomingInterviews: interviews.filter((i) => i.outcome === 'pending' && i.date >= today).length,
    offers: applications.filter((a) => furthestStage(a) === 5).length,
    due: open.filter((t) => t.dueDate <= today).length,
    overdue: open.filter((t) => t.dueDate < today).length,
  };
}

/** How many applications reached each step, or went past it. */
export const funnel = (applications) =>
  Object.values(STATUS)
    .filter((s) => s.stage >= 1)
    .map((s) => ({ ...s, count: applications.filter((a) => furthestStage(a) >= s.stage).length }));

export function weeklyApplications(applications, weeks = 8, now = new Date()) {
  const counts = new Map(recentWeeks(weeks, now).map((w) => [w, 0]));
  for (const { dateApplied, status } of applications) {
    if (!dateApplied || status === 'interested') continue;
    const week = weekKeyOf(dateApplied);
    if (counts.has(week)) counts.set(week, counts.get(week) + 1);
  }
  return [...counts].map(([week, count]) => ({ week, count }));
}
