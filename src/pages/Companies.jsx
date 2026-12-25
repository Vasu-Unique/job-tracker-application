import { Building2, Pencil, Plus, SearchX, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ExternalLink } from '@/components/common/Fact';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { DataTable, aboveRow, rowTarget } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { STATUS } from '@/data/constants';
import { confirmDeleteCompany } from '@/features/recordActions';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { normalise, plural } from '@/utils/text';
import { hostOf } from '@/utils/urls';

const open = (row) => openOverlay('companyDetails', { id: row.id });
const Name = ({ row }) => <button type="button" onClick={() => open(row)} className={rowTarget}>{row.name}</button>;
const Actions = ({ row }) => (
  <span className={aboveRow}>
    <RowMenu label={`Actions for ${row.name}`}>
      <MenuItem icon={Pencil} onSelect={() => openOverlay('company', { company: row })}>Edit</MenuItem>
      <MenuItem icon={Trash2} danger onSelect={() => confirmDeleteCompany(row.id)}>Delete</MenuItem>
    </RowMenu>
  </span>
);
const Roles = ({ row }) => (row.total ? `${plural(row.total, 'role')}, ${row.active} active` : <span className="text-ink-muted">None yet</span>);

const columns = [
  { key: 'name', label: 'Company', render: (r) => <span className="flex items-center gap-3"><Avatar name={r.name} /><Name row={r} /></span> },
  { key: 'industry', label: 'Industry', render: (r) => r.industry || <span className="text-ink-muted">Not added</span> },
  { key: 'location', label: 'Location', render: (r) => r.location || <span className="text-ink-muted">Not added</span> },
  { key: 'website', label: 'Website', className: 'max-xl:hidden', render: (r) => (r.website ? <ExternalLink href={r.website} className={aboveRow}>{hostOf(r.website)}</ExternalLink> : <span className="text-ink-muted">Not added</span>) },
  { key: 'roles', label: 'Applications', render: (r) => <Roles row={r} /> },
  { key: 'contacts', label: 'Contacts', render: (r) => <span className="tabular-nums">{r.contacts}</span> },
  { key: 'actions', label: 'Actions', className: 'w-12 text-right', render: (r) => <Actions row={r} /> },
];

export default function Companies() {
  const companies = useJobStore((s) => s.companies);
  const applications = useJobStore((s) => s.applications);
  const contacts = useJobStore((s) => s.contacts);
  const [query, setQuery] = useState('');

  const rows = companies
    .filter((c) => normalise(`${c.name} ${c.industry} ${c.location}`).includes(normalise(query)))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => {
      const roles = applications.filter((a) => a.companyId === c.id);
      return { ...c, total: roles.length, active: roles.filter((a) => !STATUS[a.status].closed).length, contacts: contacts.filter((p) => p.companyId === c.id).length };
    });
  const add = () => openOverlay('company');

  return (
    <>
      <PageHeader title="Companies" description="Where you've applied, or would like to.">
        <Button variant="primary" onClick={add}><Plus />Add company</Button>
      </PageHeader>
      {companies.length > 0 && <SearchInput className="mb-4 sm:w-72" label="Search companies" value={query} onChange={setQuery} />}
      <DataTable
        caption="Companies"
        columns={columns}
        rows={rows}
        resetKey={query}
        empty={companies.length
          ? <EmptyState icon={SearchX} title="No companies match" description="Try a different name, industry or city." />
          : <EmptyState icon={Building2} title="No companies yet" description="They're added for you when you save an application, or add one yourself." action={<Button onClick={add}>Add company</Button>} />}
        renderCard={(r) => (
          <div className="flex items-start gap-3">
            <Avatar name={r.name} />
            <div className="min-w-0 flex-1">
              <Name row={r} />
              <p className="text-ink-muted">{[r.industry, r.location].filter(Boolean).join(' · ') || 'Details not added'}</p>
              <p className="mt-2 text-label"><Roles row={r} /> · {plural(r.contacts, 'contact')}</p>
            </div>
            <Actions row={r} />
          </div>
        )}
      />
    </>
  );
}
