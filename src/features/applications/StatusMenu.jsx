import { Check, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Menu';
import { CLOSED, PIPELINE, STATUS } from '@/data/constants';
import { changeStatus } from '@/features/recordActions';
import { cn } from '@/utils/cn';

export const StatusBadge = ({ status, className }) => (
  <Badge tone={STATUS[status].tone} dot className={className}>{STATUS[status].label}</Badge>
);

/** Items shared by the badge menu and the Kanban card menu. */
export function StatusItems({ application }) {
  const item = (s) => (
    <MenuItem key={s.value} onSelect={() => changeStatus(application.id, s.value)}>
      <span className="flex-1">{s.label}</span>
      {application.status === s.value && <Check aria-label="Current status" className="size-4 text-primary" />}
    </MenuItem>
  );
  return (
    <>
      <MenuLabel>Move to</MenuLabel>
      {PIPELINE.map(item)}
      <MenuSeparator />
      {CLOSED.map(item)}
    </>
  );
}

export function StatusMenu({ application, large, className }) {
  const { label, tone } = STATUS[application.status];
  return (
    <Menu
      align="start"
      label="Change status"
      trigger={(
        <button type="button" aria-label={`Status: ${label}. Change status`} className={cn('rounded-full', className)}>
          <Badge tone={tone} dot className={cn('pr-1.5 transition hover:brightness-96', large && 'h-9 px-3.5 pr-2.5 text-sm')}>
            {label}<ChevronDown aria-hidden className="size-3.5 opacity-70" />
          </Badge>
        </button>
      )}
    >
      <StatusItems application={application} />
    </Menu>
  );
}
