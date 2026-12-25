import { ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { ACTIVITY_TYPES, labelOf } from '@/data/constants';
import { deleteRecord } from '@/features/recordActions';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { ActivityIcon } from './ActivityIcon';

export function ActivityItem({ activity }) {
  const application = useJobStore((s) => s.applications.find((a) => a.id === activity.applicationId));
  const company = useJobStore((s) => s.companies.find((c) => c.id === activity.companyId));
  const contact = useJobStore((s) => s.contacts.find((c) => c.id === activity.contactId));
  return (
    <li className="flex gap-4 py-4">
      <ActivityIcon type={activity.type} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{activity.subject}</p>
        <p className="mt-0.5 text-label text-ink-muted">
          {[labelOf(ACTIVITY_TYPES, activity.type), contact?.name, company?.name].filter(Boolean).join(' · ')}
          {application && <> · <Link to={`/applications/${application.id}`} className="font-medium text-primary underline-offset-4 hover:underline">{application.title}</Link></>}
        </p>
        {activity.notes && <p className="mt-2 max-w-prose whitespace-pre-line text-ink-soft">{activity.notes}</p>}
        {activity.nextAction && (
          <p className="mt-2 flex items-center gap-1.5 text-label font-medium text-ink-soft"><ArrowRight aria-hidden className="size-3.5 text-ink-muted" />Next: {activity.nextAction}</p>
        )}
      </div>
      <RowMenu label={`Actions for ${activity.subject}`}>
        <MenuItem icon={Pencil} onSelect={() => openOverlay('activity', { activity })}>Edit</MenuItem>
        <MenuItem icon={Trash2} danger onSelect={() => deleteRecord('activities', activity.id, 'Activity deleted')}>Delete</MenuItem>
      </RowMenu>
    </li>
  );
}
