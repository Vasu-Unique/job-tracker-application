import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { COLLECTIONS } from '@/data/constants';
import { DEFAULT_SETTINGS, buildSampleData, emptyData } from '@/data/mockData';
import { stampNew, stampUpdate, withStatus } from '@/services/applicationService';
import { DATA_VERSION, STORAGE_KEY, browserStorage, mergeData } from '@/services/storageService';
import { todayKey } from '@/utils/dates';
import { normalise } from '@/utils/text';

const APPLICATION_FIELDS = [
  'title', 'description', 'employmentType', 'experience', 'skills', 'city', 'state', 'country', 'workMode', 'venue',
  'url', 'source', 'dateApplied', 'postedSalary', 'salaryExpectation', 'status', 'contactId',
];
const pick = (values, keys) => Object.fromEntries(keys.filter((k) => k in values).map((k) => [k, values[k]]));

/** Values for fields that are still empty on a saved record. What is already there is kept. */
const gapsIn = (record, details) => Object.fromEntries(Object.entries(details).filter(([key, value]) => value && !record[key]));

const findOrCreateCompany = (companies, name, details = {}) => {
  const existing = companies.find((c) => normalise(c.name) === normalise(name));
  if (existing) {
    const gaps = gapsIn(existing, details);
    return { companies: Object.keys(gaps).length ? companies.map((c) => (c === existing ? stampUpdate(c, gaps) : c)) : companies, id: existing.id };
  }
  const company = stampNew({ name: name.trim(), website: '', location: '', industry: '', notes: '', ...details });
  return { companies: [...companies, company], id: company.id };
};

/** Keeps the primary link of an application mirrored in the job sources list. */
const syncSource = (jobSources, application) => {
  const existing = jobSources.find((s) => s.applicationId === application.id);
  const values = { name: application.source, url: application.url };
  if (!existing) return [...jobSources, stampNew({ applicationId: application.id, ...values })];
  return jobSources.map((s) => (s === existing ? stampUpdate(s, values) : s));
};

export const useJobStore = create(
  persist(
    (set, get) => ({
      ...buildSampleData(),
      settings: { ...DEFAULT_SETTINGS, isSample: true },

      /* ---------- Any collection ---------- */
      add(collection, values) {
        const record = stampNew(values);
        set((s) => ({ [collection]: [...s[collection], record] }));
        return record;
      },
      update(collection, id, patch) {
        set((s) => ({ [collection]: s[collection].map((r) => (r.id === id ? stampUpdate(r, patch) : r)) }));
      },
      /** Removes a record with everything that depends on it. Returns a function that undoes it. */
      remove(collection, id) {
        const before = get();
        const next = { [collection]: before[collection].filter((r) => r.id !== id) };
        const unlink = (keys, field) => keys.forEach((key) => {
          next[key] = (next[key] ?? before[key]).map((r) => (r[field] === id ? { ...r, [field]: '' } : r));
        });
        if (collection === 'applications') {
          for (const key of ['activities', 'tasks', 'interviews', 'jobSources']) {
            next[key] = before[key].filter((r) => r.applicationId !== id);
          }
        }
        if (collection === 'contacts') unlink(['applications', 'activities'], 'contactId');
        if (collection === 'companies') unlink(['contacts', 'activities'], 'companyId');
        set(next);

        const changedKeys = Object.keys(next);
        return () => set((now) => Object.fromEntries(changedKeys.map((key) => {
          const current = new Map(now[key].map((r) => [r.id, r]));
          const restored = before[key].flatMap((old) => {
            const row = current.get(old.id);
            const wasRemoved = !next[key].some((r) => r.id === old.id);
            if (!row) return wasRemoved ? [old] : [];
            // Put back only the link this removal cleared, keeping any later edit.
            const links = {};
            for (const field of ['contactId', 'companyId']) if (old[field] === id && !row[field]) links[field] = id;
            return [{ ...row, ...links }];
          });
          const known = new Set(before[key].map((r) => r.id));
          return [key, [...restored, ...now[key].filter((r) => !known.has(r.id))]];
        })));
      },

      /* ---------- Applications ---------- */
      createApplication(values) {
        const state = get();
        const { companies, id: companyId } = findOrCreateCompany(state.companies, values.companyName, {
          website: values.companyWebsite ?? '', industry: values.companyIndustry ?? '',
        });

        let { contacts } = state;
        let contactId = '';
        if (values.recruiterName || values.recruiterEmail) {
          const email = normalise(values.recruiterEmail);
          const name = normalise(values.recruiterName);
          const existing = contacts.find((c) =>
            (email && normalise(c.email) === email) || (name && c.companyId === companyId && normalise(c.name) === name));
          const details = {
            name: values.recruiterName || values.recruiterEmail,
            designation: values.recruiterDesignation, email: values.recruiterEmail,
            phone: values.recruiterPhone, linkedin: values.recruiterLinkedin,
          };
          if (existing) {
            contacts = contacts.map((c) => (c === existing ? stampUpdate(c, gapsIn(existing, details)) : c));
            contactId = existing.id;
          } else {
            const contact = stampNew({ ...details, companyId, notes: '' });
            contacts = [...contacts, contact];
            contactId = contact.id;
          }
        }

        const at = new Date().toISOString();
        const application = stampNew({
          ...pick(values, APPLICATION_FIELDS),
          companyId, contactId, notes: '',
          statusHistory: [
            { from: null, to: 'interested', at },
            ...(values.status === 'interested' ? [] : [{ from: 'interested', to: values.status, at }]),
          ],
        });
        const followUp = values.followUpDate && stampNew({
          title: `Follow up with ${values.recruiterName || values.companyName}`,
          applicationId: application.id, dueDate: values.followUpDate, priority: 'medium',
          kind: 'follow_up', notes: '', completed: false, completedAt: null,
        });

        set({
          companies,
          contacts,
          applications: [...state.applications, application],
          tasks: followUp ? [...state.tasks, followUp] : state.tasks,
          jobSources: syncSource(state.jobSources, application),
        });
        return application;
      },
      updateApplication(id, values) {
        set((s) => {
          const { companies, id: companyId } = findOrCreateCompany(s.companies, values.companyName);
          const { status, ...rest } = pick(values, APPLICATION_FIELDS);
          const updated = withStatus(stampUpdate(s.applications.find((a) => a.id === id), { ...rest, companyId }), status);
          return {
            companies,
            applications: s.applications.map((a) => (a.id === id ? updated : a)),
            jobSources: syncSource(s.jobSources, updated),
          };
        });
      },
      setStatus(id, status) {
        set((s) => ({ applications: s.applications.map((a) => (a.id === id ? withStatus(a, status) : a)) }));
      },

      /* ---------- Activities and tasks ---------- */
      addActivity({ nextActionDate, ...values }) {
        const activity = stampNew(values);
        const task = values.nextAction && nextActionDate && stampNew({
          title: values.nextAction, applicationId: values.applicationId, dueDate: nextActionDate,
          priority: 'medium', kind: 'follow_up', notes: '', completed: false, completedAt: null,
        });
        set((s) => ({ activities: [...s.activities, activity], tasks: task ? [...s.tasks, task] : s.tasks }));
        return { activity, task };
      },
      toggleTask(id) {
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id
            ? stampUpdate(t, { completed: !t.completed, completedAt: t.completed ? null : new Date().toISOString() })
            : t)),
        }));
      },

      /* ---------- Workspace ---------- */
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      importData({ data, settings }, mode) {
        const s = get();
        set(mode === 'replace'
          ? { ...data, settings }
          : { ...mergeData(s, data), settings: { ...s.settings, isSample: false } });
      },
      clearAll: () => set((s) => ({ ...emptyData(), settings: { ...s.settings, isSample: false } })),
      loadSample: () => set((s) => ({ ...buildSampleData(todayKey()), settings: { ...s.settings, isSample: true } })),
      restore: (snapshot) => set(snapshot),
    }),
    {
      name: STORAGE_KEY,
      version: DATA_VERSION,
      storage: browserStorage,
      partialize: (s) => Object.fromEntries([...COLLECTIONS, 'settings'].map((key) => [key, s[key]])),
      merge: (saved, current) => {
        if (!saved || typeof saved !== 'object') return current;
        const lists = Object.fromEntries(COLLECTIONS.map((key) => [key, Array.isArray(saved[key]) ? saved[key] : []]));
        return { ...current, ...lists, settings: { ...DEFAULT_SETTINGS, ...saved.settings } };
      },
    },
  ),
);

/** A copy of the user's data, used to undo workspace-wide actions. */
export const takeSnapshot = () => {
  const s = useJobStore.getState();
  return Object.fromEntries([...COLLECTIONS, 'settings'].map((key) => [key, s[key]]));
};

// Keep two open tabs in step, so one does not overwrite the other's changes.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY && event.newValue) useJobStore.persist.rehydrate();
  });
}
