import { format, parseISO } from 'date-fns';
import { Check, ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ExternalLink } from '@/components/common/Fact';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Menu, MenuItem, RowMenu } from '@/components/ui/Menu';
import { INTERVIEW_OUTCOMES, optionOf } from '@/data/constants';
import { deleteRecord } from '@/features/recordActions';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { cn } from '@/utils/cn';
import { formatTime, todayKey } from '@/utils/dates';

export function DateTile({ date }) {
  const day = parseISO(date);
  const isToday = date === todayKey();
  return (
    <time dateTime={date} className={cn('flex size-13 shrink-0 flex-col items-center justify-center rounded-control border border-line bg-subtle leading-tight', isToday && 'border-now/25 bg-now-soft text-now')}>
      <span className="text-section font-bold tabular-nums">{format(day, 'd')}</span>
      <span className={cn('text-xs', !isToday && 'text-ink-muted')}>{format(day, 'MMM')}</span>
    </time>
  );
}

function OutcomeMenu({ interview }) {
  const outcome = optionOf(INTERVIEW_OUTCOMES, interview.outcome);
  const label = interview.outcome === 'pending' && interview.date >= todayKey() ? 'Scheduled' : outcome.label;
  return (
    <Menu
      label="Set outcome"
      trigger={(
        <button type="button" aria-label={`Outcome: ${label}. Change outcome`} className="rounded-full">
          <Badge tone={outcome.tone} dot className="pr-1.5 transition hover:brightness-96">{label}<ChevronDown aria-hidden className="size-3.5 opacity-70" /></Badge>
        </button>
      )}
    >
      {INTERVIEW_OUTCOMES.map((o) => (
        <MenuItem key={o.value} onSelect={() => useJobStore.getState().update('interviews', interview.id, { outcome: o.value })}>
          <span className="flex-1">{o.label}</span>
          {o.value === interview.outcome && <Check aria-label="Current outcome" className="size-4 text-primary" />}
        </MenuItem>
      ))}
    </Menu>
  );
}

export function InterviewCard({ interview, hideApplication }) {
  const application = useJobStore((s) => s.applications.find((a) => a.id === interview.applicationId));
  const company = useJobStore((s) => s.companies.find((c) => c.id === application?.companyId));
  return (
    <Card as="li" className="p-4 sm:p-5">
      <div className="flex gap-4">
        <DateTile date={interview.date} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="font-semibold">{interview.round}</h3>
            <OutcomeMenu interview={interview} />
          </div>
          {!hideApplication && application && (
            <p className="mt-0.5"><Link to={`/applications/${application.id}`} className="text-ink-soft underline-offset-4 hover:underline">{application.title}, {company?.name}</Link></p>
          )}
          <p className="mt-1 text-label text-ink-muted">
            {[formatTime(interview.time), interview.mode, interview.interviewer && `with ${interview.interviewer}`].filter(Boolean).join(' · ')}
          </p>
          {interview.link && <p className="mt-1.5 text-label break-words"><ExternalLink href={interview.link} /></p>}
          {interview.prepNotes && <p className="mt-3 max-w-prose rounded-control bg-subtle px-3.5 py-2.5 text-label whitespace-pre-line text-ink-soft">{interview.prepNotes}</p>}
        </div>
        <RowMenu label={`Actions for ${interview.round}`}>
          <MenuItem icon={Pencil} onSelect={() => openOverlay('interview', { interview })}>Edit</MenuItem>
          <MenuItem icon={Trash2} danger onSelect={() => deleteRecord('interviews', interview.id, 'Interview deleted')}>Delete</MenuItem>
        </RowMenu>
      </div>
    </Card>
  );
}
