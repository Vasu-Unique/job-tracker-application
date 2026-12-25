import { Eye, ExternalLink as OpenIcon, Pencil, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { DueDate } from '@/components/common/DueDate';
import { DataTable, aboveRow, rowTarget } from '@/components/tables/DataTable';
import { MenuItem, MenuSeparator, RowMenu } from '@/components/ui/Menu';
import { confirmDeleteApplication } from '@/features/recordActions';
import { formatDate } from '@/utils/dates';
import { safeHref } from '@/utils/urls';
import { StatusMenu } from './StatusMenu';

const placeOf = (row) => [row.city || row.country, row.workMode].filter(Boolean).join(', ');
const orDash = (value) => value || <span className="text-ink-muted">Not added</span>;

function Actions({ row }) {
  const navigate = useNavigate();
  const href = safeHref(row.url);
  return (
    <span className={aboveRow}>
      <RowMenu label={`Actions for ${row.title} at ${row.companyName}`}>
        <MenuItem icon={Eye} onSelect={() => navigate(`/applications/${row.id}`)}>Open</MenuItem>
        <MenuItem icon={Pencil} onSelect={() => navigate(`/applications/${row.id}/edit`)}>Edit</MenuItem>
        {href && <MenuItem icon={OpenIcon} asChild><a href={href} target="_blank" rel="noreferrer noopener"><OpenIcon aria-hidden className="size-4 text-ink-muted" />Job posting</a></MenuItem>}
        <MenuSeparator />
        <MenuItem icon={Trash2} danger onSelect={() => confirmDeleteApplication(row.id)}>Delete</MenuItem>
      </RowMenu>
    </span>
  );
}

const columns = [
  {
    key: 'company', label: 'Company', sortable: true,
    render: (r) => <span className="flex items-center gap-3"><Avatar name={r.companyName} /><span className="font-medium">{r.companyName}</span></span>,
  },
  { key: 'title', label: 'Job title', sortable: true, render: (r) => <Link to={`/applications/${r.id}`} className={rowTarget}>{r.title}</Link> },
  { key: 'location', label: 'Location', sortable: true, className: 'max-xl:hidden', render: (r) => orDash(placeOf(r)) },
  { key: 'source', label: 'Source', sortable: true, className: 'max-xl:hidden whitespace-nowrap', render: (r) => orDash(r.source) },
  { key: 'dateApplied', label: 'Applied', sortable: true, className: 'whitespace-nowrap', render: (r) => (r.dateApplied ? formatDate(r.dateApplied) : <span className="text-ink-muted">Not yet</span>) },
  { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusMenu application={r} className={aboveRow} /> },
  { key: 'followUp', label: 'Next follow-up', sortable: true, render: (r) => (r.followUp ? <DueDate date={r.followUp.dueDate} /> : <span className="text-ink-muted">None</span>) },
  { key: 'actions', label: 'Actions', className: 'w-12 text-right', render: (r) => <Actions row={r} /> },
];

const renderCard = (row) => (
  <>
    <div className="flex items-start gap-3">
      <Avatar name={row.companyName} />
      <div className="min-w-0 flex-1">
        <Link to={`/applications/${row.id}`} className={rowTarget}>{row.title}</Link>
        <p className="text-ink-muted">{[row.companyName, placeOf(row)].filter(Boolean).join(' · ')}</p>
      </div>
      <Actions row={row} />
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-label">
      <StatusMenu application={row} className={aboveRow} />
      {row.followUp
        ? <span>Follow up: <DueDate date={row.followUp.dueDate} /></span>
        : <span className="text-ink-muted">{row.dateApplied ? `Applied ${formatDate(row.dateApplied)}` : 'Not applied yet'}</span>}
    </div>
  </>
);

export const ApplicationsTable = (props) => <DataTable caption="Applications" columns={columns} renderCard={renderCard} {...props} />;
