import { Activity, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { ACTIVITY_TYPES } from '@/data/constants';
import { ActivityItem } from '@/features/activities/ActivityList';
import { useCompanyOptions } from '@/features/useOptions';
import { groupByDate, sortActivities } from '@/services/activityService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { daysFromToday, formatLongDate, relativeDay } from '@/utils/dates';
import { normalise } from '@/utils/text';

const PAGE = 40;

export default function Activities() {
  const activities = useJobStore((s) => s.activities);
  const companies = useJobStore((s) => s.companies);
  const contacts = useJobStore((s) => s.contacts);
  const companyOptions = useCompanyOptions();
  const [filters, setFilters] = useState({ query: '', type: '', companyId: '' });
  const [limit, setLimit] = useState(PAGE);
  const set = (patch) => { setFilters((f) => ({ ...f, ...patch })); setLimit(PAGE); };

  const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? '';
  const matches = sortActivities(activities.filter((a) =>
    (!filters.type || a.type === filters.type)
    && (!filters.companyId || a.companyId === filters.companyId)
    && normalise(`${a.subject} ${a.notes} ${nameOf(companies, a.companyId)} ${nameOf(contacts, a.contactId)}`).includes(normalise(filters.query))));
  const add = () => openOverlay('activity');

  return (
    <>
      <PageHeader title="Activities" description="Emails, messages, calls and submissions, newest first.">
        <Button variant="primary" onClick={add}><Plus />Add activity</Button>
      </PageHeader>

      {!activities.length ? (
        <Card><EmptyState icon={Activity} title="Nothing recorded yet" description="Add an activity after you email, message or call someone about a role." action={<Button onClick={add}>Add activity</Button>} /></Card>
      ) : (
        <div className="max-w-3xl">
          <div className="mb-6 flex flex-wrap gap-2.5">
            <SearchInput className="w-full sm:w-64" label="Search activities" value={filters.query} onChange={(query) => set({ query })} />
            <Select size="sm" aria-label="Filter by type" className="w-[calc(50%-0.3125rem)] sm:w-40" emptyLabel="All types" value={filters.type} onValueChange={(type) => set({ type })} options={ACTIVITY_TYPES} />
            <Select size="sm" aria-label="Filter by company" className="w-[calc(50%-0.3125rem)] sm:w-52" emptyLabel="All companies" value={filters.companyId} onValueChange={(companyId) => set({ companyId })} options={companyOptions} />
          </div>
          {!matches.length && <Card><EmptyState icon={SearchX} title="No activities match" description="Try a different search or filter." /></Card>}
          {groupByDate(matches.slice(0, limit)).map(({ date, entries }) => (
            <section key={date} className="mb-5">
              <h2 className="mb-2 text-label font-semibold text-ink-muted">
                {daysFromToday(date) >= -1 ? `${relativeDay(date)}, ` : ''}{formatLongDate(date)}
              </h2>
              <Card><ul className="divide-y divide-line px-4 sm:px-5">{entries.map((a) => <ActivityItem key={a.id} activity={a} />)}</ul></Card>
            </section>
          ))}
          {matches.length > limit && <Button className="w-full" onClick={() => setLimit(limit + PAGE)}>Show older activity</Button>}
        </div>
      )}
    </>
  );
}
