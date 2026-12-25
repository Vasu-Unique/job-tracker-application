import { Briefcase, KanbanSquare, List, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Segmented } from '@/components/ui/Tabs';
import { SOURCES, STATUSES, WORK_MODES } from '@/data/constants';
import { ApplicationsTable } from '@/features/applications/ApplicationsTable';
import { KanbanBoard } from '@/features/applications/KanbanBoard';
import { useApplicationRows } from '@/features/useOptions';
import { filterRows, sortRows } from '@/services/applicationService';
import { plural } from '@/utils/text';

const VIEWS = [{ value: 'list', label: 'List', icon: List }, { value: 'board', label: 'Board', icon: KanbanSquare }];
const SORTS = [
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'dateApplied:desc', label: 'Newest applied' },
  { value: 'followUp:asc', label: 'Next follow-up' },
  { value: 'company:asc', label: 'Company A to Z' },
];

export default function Applications() {
  const navigate = useNavigate();
  const rows = useApplicationRows();
  // Filters live in the address, so going back from a job keeps them.
  const [params, setParams] = useSearchParams();
  const get = (key) => params.get(key) ?? '';
  const [sort, setSort] = useState({ key: 'updatedAt', direction: 'desc' });
  const set = (patch) => setParams((current) => {
    const next = new URLSearchParams(current);
    Object.entries(patch).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    return next;
  }, { replace: true });

  const view = get('view') === 'board' ? 'board' : 'list';
  const filters = { query: get('q'), status: view === 'list' ? get('status') : '', source: get('source'), workMode: get('mode') };
  const filtered = Object.values(filters).some(Boolean);
  const visible = sortRows(filterRows(rows, filters), sort.key, sort.direction);
  const onSort = (key) => setSort((s) => ({ key, direction: s.key === key && s.direction === 'asc' ? 'desc' : 'asc' }));
  const clear = () => set({ q: '', status: '', source: '', mode: '' });

  const add = <Button variant="primary" asChild><Link to="/applications/new"><Plus />Add application</Link></Button>;

  return (
    <>
      <PageHeader title="Applications" description="Every role you're tracking, from interested to offer.">
        <Segmented label="View" value={view} onChange={(v) => set({ view: v === 'board' ? 'board' : '' })} options={VIEWS} />
        {add}
      </PageHeader>

      {!rows.length ? (
        <Card><EmptyState icon={Briefcase} title="No applications yet" description="Add the first job you're interested in. A link to the posting is enough to begin." action={<Button variant="primary" onClick={() => navigate('/applications/new')}>Add application</Button>} /></Card>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <SearchInput className="w-full sm:w-64" label="Search applications" value={filters.query} onChange={(q) => set({ q })} />
            {view === 'list' && (
              <Select size="sm" aria-label="Filter by status" className="w-[calc(50%-0.3125rem)] sm:w-48" emptyLabel="All statuses" value={filters.status} onValueChange={(status) => set({ status })} options={[{ value: 'active', label: 'Active only' }, ...STATUSES]} />
            )}
            <Select size="sm" aria-label="Filter by source" className="w-[calc(50%-0.3125rem)] sm:w-44" emptyLabel="All sources" value={filters.source} onValueChange={(source) => set({ source })} options={SOURCES} />
            <Select size="sm" aria-label="Filter by work mode" className="w-[calc(50%-0.3125rem)] sm:w-40" emptyLabel="Any work mode" value={filters.workMode} onValueChange={(mode) => set({ mode })} options={WORK_MODES} />
            {filtered && <Button variant="link" className="px-1!" onClick={clear}>Clear filters</Button>}
            <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto">
              <p role="status" className="text-label text-ink-muted">{filtered ? `${visible.length} of ${rows.length}` : plural(rows.length, 'application')}</p>
              {view === 'list' && (
                <Select size="sm" aria-label="Sort by" className="w-48 lg:hidden" placeholder="Sort by" value={`${sort.key}:${sort.direction}`} onValueChange={(v) => { const [key, direction] = v.split(':'); setSort({ key, direction }); }} options={SORTS} />
              )}
            </div>
          </div>

          {view === 'board' ? <KanbanBoard rows={visible} /> : (
            <ApplicationsTable
              rows={visible}
              sort={sort}
              onSort={onSort}
              resetKey={JSON.stringify([filters, sort])}
              empty={<EmptyState icon={SearchX} title="No applications match" description="Try a different search or remove a filter." action={<Button onClick={clear}>Clear filters</Button>} />}
            />
          )}
        </>
      )}
    </>
  );
}
