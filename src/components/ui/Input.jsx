import { cn } from '@/utils/cn';

const field =
  'w-full rounded-control border border-line-strong bg-surface text-base text-ink shadow-control outline-primary/25 transition-colors placeholder:text-ink-muted hover:border-ink-muted/50 focus:border-primary focus:outline-2 focus:outline-offset-0 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-muted aria-invalid:border-red sm:text-sm';

export function Input({ icon: Icon, className, ...props }) {
  const input = <input className={cn(field, 'h-11 px-3.5', Icon && 'pl-10', className)} {...props} />;
  if (!Icon) return input;
  return (
    <span className="relative block w-full">
      <Icon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted" />
      {input}
    </span>
  );
}

export function Textarea({ className, rows = 4, ...props }) {
  return <textarea rows={rows} className={cn(field, 'block resize-y px-3.5 py-2.5 leading-relaxed', className)} {...props} />;
}
