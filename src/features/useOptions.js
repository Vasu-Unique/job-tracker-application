import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { toRows } from '@/services/applicationService';
import { useJobStore } from '@/store/useJobStore';

/** Applications joined with their company, contact and next follow-up. */
export function useApplicationRows() {
  const data = useJobStore(useShallow(({ applications, companies, contacts, tasks }) => ({ applications, companies, contacts, tasks })));
  return useMemo(() => toRows(data), [data]);
}

const byLabel = (a, b) => a.label.localeCompare(b.label);

export function useApplicationOptions() {
  const rows = useApplicationRows();
  return useMemo(() => rows.map((r) => ({ value: r.id, label: `${r.title}, ${r.companyName}` })).sort(byLabel), [rows]);
}
export function useCompanyOptions() {
  const companies = useJobStore((s) => s.companies);
  return useMemo(() => companies.map((c) => ({ value: c.id, label: c.name })).sort(byLabel), [companies]);
}
export function useContactOptions() {
  const contacts = useJobStore((s) => s.contacts);
  return useMemo(() => contacts.map((c) => ({ value: c.id, label: c.name })).sort(byLabel), [contacts]);
}

