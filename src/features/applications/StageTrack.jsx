import { PIPELINE, STATUS } from '@/data/constants';
import { furthestStage } from '@/services/applicationService';
import { cn } from '@/utils/cn';

/** Six segments showing how far an application got. Grey when it is closed. */
export function StageTrack({ application, labels }) {
  const reached = furthestStage(application);
  const { closed, label } = STATUS[application.status];
  return (
    <ol aria-label={`${label}. Step ${reached + 1} of ${PIPELINE.length}`} className="flex gap-1.5">
      {PIPELINE.map((step) => (
        <li key={step.value} aria-hidden className="min-w-0 flex-1">
          <span className={cn('block h-1.5 rounded-full bg-hover', step.stage <= reached && (closed ? 'bg-ink-muted/50' : 'bg-primary'))} />
          {labels && (
            <span className={cn('mt-2 hidden truncate text-label text-ink-muted sm:block', step.stage === reached && 'font-semibold text-ink')}>{step.label}</span>
          )}
        </li>
      ))}
    </ol>
  );
}
