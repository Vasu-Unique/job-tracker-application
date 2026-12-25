import { Pencil, Plus, SearchX, Trash2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/common/Avatar';
import { EmptyState } from '@/components/common/EmptyState';
import { ExternalLink } from '@/components/common/Fact';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { DataTable, aboveRow, rowTarget } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/Button';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Select } from '@/components/ui/Select';
import { EmailLink, PhoneLink } from '@/features/contacts/ContactDrawer';
import { confirmDeleteContact } from '@/features/recordActions';
import { useCompanyOptions } from '@/features/useOptions';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatDate } from '@/utils/dates';
import { normalise } from '@/utils/text';

const Name = ({ row }) => <button type="button" onClick={() => openOverlay('contactDetails', { id: row.id })} className={rowTarget}>{row.name}</button>;
const Actions = ({ row }) => (
  <span className={aboveRow}>
    <RowMenu label={`Actions for ${row.name}`}>
      <MenuItem icon={Pencil} onSelect={() => openOverlay('contact', { contact: row })}>Edit</MenuItem>
      <MenuItem icon={Trash2} danger onSelect={() => confirmDeleteContact(row.id)}>Delete</MenuItem>
    </RowMenu>
  </span>
);
const none = <span className="text-ink-muted">Not added</span>;

const columns = [
  { key: 'name', label: 'Name', render: (r) => <span className="flex items-center gap-3"><Avatar name={r.name} round /><span><Name row={r} /><span className="block text-label text-ink-muted">{r.designation}</span></span></span> },
  { key: 'company', label: 'Company', render: (r) => r.companyName || none },
  { key: 'email', label: 'Email', render: (r) => (r.email ? <span className={`${aboveRow} break-all`}><EmailLink email={r.email} /></span> : none) },
  { key: 'phone', label: 'Phone', className: 'max-xl:hidden whitespace-nowrap', render: (r) => (r.phone ? <span className={aboveRow}><PhoneLink phone={r.phone} /></span> : none) },
  { key: 'linkedin', label: 'LinkedIn', className: 'max-xl:hidden', render: (r) => (r.linkedin ? <ExternalLink href={r.linkedin} className={aboveRow}>Profile</ExternalLink> : none) },
  { key: 'last', label: 'Last contact', className: 'whitespace-nowrap', render: (r) => (r.last ? formatDate(r.last) : <span className="text-ink-muted">Never</span>) },
  { key: 'actions', label: 'Actions', className: 'w-12 text-right', render: (r) => <Actions row={r} /> },
];

export default function Contacts() {
  const contacts = useJobStore((s) => s.contacts);
  const companies = useJobStore((s) => s.companies);
  const activities = useJobStore((s) => s.activities);
  const companyOptions = useCompanyOptions();
  const [query, setQuery] = useState('');
  const [companyId, setCompanyId] = useState('');

  const rows = contacts
    .map((c) => ({
      ...c,
      companyName: companies.find((x) => x.id === c.companyId)?.name ?? '',
      last: activities.filter((a) => a.contactId === c.id).map((a) => a.date).sort().at(-1),
    }))
    .filter((c) => (!companyId || c.companyId === companyId) && normalise(`${c.name} ${c.designation} ${c.email} ${c.companyName}`).includes(normalise(query)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const add = () => openOverlay('contact');

  return (
    <>
      <PageHeader title="Contacts" description="Recruiters and hiring managers you've met along the way.">
        <Button variant="primary" onClick={add}><Plus />Add contact</Button>
      </PageHeader>
      {contacts.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2.5">
          <SearchInput className="w-full sm:w-72" label="Search contacts" value={query} onChange={setQuery} />
          <Select size="sm" aria-label="Filter by company" className="w-full sm:w-56" emptyLabel="All companies" value={companyId} onValueChange={setCompanyId} options={companyOptions} />
        </div>
      )}
      <DataTable
        caption="Contacts"
        columns={columns}
        rows={rows}
        resetKey={query + companyId}
        empty={contacts.length
          ? <EmptyState icon={SearchX} title="No contacts match" description="Try a different name or company." />
          : <EmptyState icon={UsersRound} title="No contacts yet" description="Save recruiters here so their details are a click away." action={<Button onClick={add}>Add contact</Button>} />}
        renderCard={(r) => (
          <div className="flex items-start gap-3">
            <Avatar name={r.name} round />
            <div className="min-w-0 flex-1">
              <Name row={r} />
              <p className="text-ink-muted">{[r.designation, r.companyName].filter(Boolean).join(', ')}</p>
              <p className="mt-2 text-label break-all">{r.email && <span className={aboveRow}><EmailLink email={r.email} /></span>}</p>
              <p className="text-label">{r.phone && <span className={aboveRow}><PhoneLink phone={r.phone} /></span>}</p>
            </div>
            <Actions row={r} />
          </div>
        )}
      />
    </>
  );
}
