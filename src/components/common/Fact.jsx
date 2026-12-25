import { safeHref } from '@/utils/urls';
import { cn } from '@/utils/cn';

/** Label and value pair. An empty value says so instead of leaving a gap. */
export function Fact({ label, children, empty = 'Not added', className }) {
  const missing = children === '' || children === null || children === undefined;
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-label text-ink-muted">{label}</dt>
      <dd className={cn('mt-0.5 font-medium break-words', missing && 'font-normal text-ink-muted')}>{missing ? empty : children}</dd>
    </div>
  );
}

/** Opens a web address in a new tab. Text that is not a safe link stays text. */
export function ExternalLink({ href, children, className }) {
  const safe = safeHref(href);
  if (!safe) return children ?? href ?? null;
  return (
    <a href={safe} target="_blank" rel="noreferrer noopener" className={cn('font-medium text-primary underline-offset-4 hover:underline', className)}>
      {children ?? href}
    </a>
  );
}
