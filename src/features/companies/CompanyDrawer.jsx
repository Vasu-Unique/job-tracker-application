import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/common/Avatar';
import { ExternalLink, Fact } from '@/components/common/Fact';
import { Button } from '@/components/ui/Button';
import { Drawer, OverlayHeader } from '@/components/ui/Overlay';
import { StatusBadge } from '@/features/applications/StatusMenu';
import { ActivityItem } from '@/features/activities/ActivityList';
import { confirmDeleteCompany } from '@/features/recordActions';
import { useApplicationRows } from '@/features/useOptions';
import { sortActivities } from '@/services/activityService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatDate } from '@/utils/dates';
import { hostOf } from '@/utils/urls';

export function DrawerSection({ title, action, empty, children }) {
  return (
    <section>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-section font-semibold">{title}</h3>
        {action}
      </div>
      {empty ? <p className="text-ink-muted">{empty}</p> : children}
    </section>
  );
}

export function ApplicationLinks({ rows, onOpen, showCompany }) {
  const navigate = useNavigate();
  return (
    <ul className="divide-y divide-line rounded-card border border-line">
      {rows.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => { onOpen(); navigate(`/applications/${r.id}`); }} className="flex w-full items-center justify-between gap-3 rounded-card px-4 py-3 text-left transition-colors hover:bg-subtle focus-visible:-outline-offset-2">
            <span className="min-w-0">
              <span className="block font-medium">{r.title}</span>
              <span className="block text-label text-ink-muted">{showCompany ? r.companyName : r.dateApplied ? `Applied ${formatDate(r.dateApplied)}` : 'Not applied yet'}</span>
            </span>
            <StatusBadge status={r.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function CompanyDrawer({ id, onClose }) {
  const company = useJobStore((s) => s.companies.find((c) => c.id === id));
  const allContacts = useJobStore((s) => s.contacts);
  const allActivities = useJobStore((s) => s.activities);
  const rows = useApplicationRows().filter((r) => r.companyId === id);
  if (!company) return null;
  const contacts = allContacts.filter((c) => c.companyId === id);
  const activities = sortActivities(allActivities.filter((a) => a.companyId === id)).slice(0, 5);

  return (
    <Drawer onClose={onClose}>
      <OverlayHeader media={<Avatar name={company.name} size="lg" className="bg-surface" />} title={company.name} description={company.industry || 'Company'}>
        <dl className="mt-5 grid grid-cols-2 gap-4">
          <Fact label="Location">{company.location}</Fact>
          <Fact label="Website">{company.website && <ExternalLink href={company.website}>{hostOf(company.website)}</ExternalLink>}</Fact>
        </dl>
      </OverlayHeader>
      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-5 py-5 sm:px-7">
        {company.notes && <p className="whitespace-pre-line text-ink-soft">{company.notes}</p>}
        <DrawerSection title="Applications" empty={!rows.length && 'No applications at this company yet.'}>
          <ApplicationLinks rows={rows} onOpen={onClose} />
        </DrawerSection>
        <DrawerSection
          title="Contacts"
          empty={!contacts.length && 'No contacts here yet.'}
          action={<Button size="sm" variant="soft" onClick={() => openOverlay('contact', { defaults: { companyId: id } })}><Plus />Add contact</Button>}
        >
          <ul className="divide-y divide-line rounded-card border border-line">
            {contacts.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => openOverlay('contactDetails', { id: c.id })} className="flex w-full items-center gap-3 rounded-card px-4 py-3 text-left hover:bg-subtle focus-visible:-outline-offset-2">
                  <Avatar name={c.name} round />
                  <span><span className="block font-medium">{c.name}</span><span className="block text-label text-ink-muted">{c.designation || 'Role not added'}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </DrawerSection>
        <DrawerSection title="Latest activity" empty={!activities.length && 'Nothing recorded yet.'}>
          <ul className="-mt-2 divide-y divide-line" onClick={(e) => e.target.closest('a') && onClose()}>{activities.map((a) => <ActivityItem key={a.id} activity={a} />)}</ul>
        </DrawerSection>
      </div>
      <footer className="flex justify-between gap-2.5 border-t border-line px-5 py-4 sm:px-7">
        <Button variant="ghost" className="text-red hover:bg-red-soft hover:text-red" onClick={() => confirmDeleteCompany(id)}><Trash2 />Delete</Button>
        <Button onClick={() => openOverlay('company', { company })}><Pencil />Edit company</Button>
      </footer>
    </Drawer>
  );
}
