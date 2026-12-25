import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { ExternalLink, Fact } from '@/components/common/Fact';
import { Button } from '@/components/ui/Button';
import { Drawer, OverlayHeader } from '@/components/ui/Overlay';
import { ActivityItem } from '@/features/activities/ActivityList';
import { ApplicationLinks, DrawerSection } from '@/features/companies/CompanyDrawer';
import { confirmDeleteContact } from '@/features/recordActions';
import { useApplicationRows } from '@/features/useOptions';
import { sortActivities } from '@/services/activityService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';

const link = 'text-primary underline-offset-4 hover:underline';
export const EmailLink = ({ email }) => <a href={`mailto:${email}`} className={link}>{email}</a>;
export const PhoneLink = ({ phone }) => <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className={link}>{phone}</a>;

export function ContactDrawer({ id, onClose }) {
  const contact = useJobStore((s) => s.contacts.find((c) => c.id === id));
  const company = useJobStore((s) => s.companies.find((c) => c.id === contact?.companyId));
  const allActivities = useJobStore((s) => s.activities);
  const rows = useApplicationRows().filter((r) => r.contactId === id);
  if (!contact) return null;
  const activities = sortActivities(allActivities.filter((a) => a.contactId === id));

  return (
    <Drawer onClose={onClose}>
      <OverlayHeader
        media={<Avatar name={contact.name} round size="lg" className="bg-surface" />}
        title={contact.name}
        description={[contact.designation, company?.name].filter(Boolean).join(', ') || 'Contact'}
      >
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <Fact label="Email">{contact.email && <EmailLink email={contact.email} />}</Fact>
          <Fact label="Phone">{contact.phone && <PhoneLink phone={contact.phone} />}</Fact>
          <Fact label="LinkedIn" className="sm:col-span-2">{contact.linkedin && <ExternalLink href={contact.linkedin} />}</Fact>
        </dl>
      </OverlayHeader>
      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-5 py-5 sm:px-7">
        {contact.notes && <p className="whitespace-pre-line text-ink-soft">{contact.notes}</p>}
        <DrawerSection title="Applications" empty={!rows.length && 'Not linked to an application.'}>
          <ApplicationLinks rows={rows} onOpen={onClose} showCompany />
        </DrawerSection>
        <DrawerSection
          title="Communication"
          empty={!activities.length && 'No emails, messages or calls recorded.'}
          action={(
            <Button size="sm" variant="soft" onClick={() => openOverlay('activity', { defaults: { contactId: id, companyId: contact.companyId, applicationId: rows.length === 1 ? rows[0].id : '' } })}>
              <Plus />Add activity
            </Button>
          )}
        >
          <ul className="-mt-2 divide-y divide-line" onClick={(e) => e.target.closest('a') && onClose()}>{activities.map((a) => <ActivityItem key={a.id} activity={a} />)}</ul>
        </DrawerSection>
      </div>
      <footer className="flex justify-between gap-2.5 border-t border-line px-5 py-4 sm:px-7">
        <Button variant="ghost" className="text-red hover:bg-red-soft hover:text-red" onClick={() => confirmDeleteContact(id)}><Trash2 />Delete</Button>
        <Button onClick={() => openOverlay('contact', { contact })}><Pencil />Edit contact</Button>
      </footer>
    </Drawer>
  );
}
