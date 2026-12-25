import { cn } from '@/utils/cn';

const TONES = {
  neutral: 'bg-hover text-ink-soft',
  indigo: 'bg-primary-soft text-primary',
  blue: 'bg-blue-soft text-blue',
  teal: 'bg-teal-soft text-teal',
  green: 'bg-green-soft text-green',
  amber: 'bg-amber-soft text-amber',
  red: 'bg-red-soft text-red',
  now: 'bg-now-soft text-now',
};

export function Badge({ tone = 'neutral', dot, className, children }) {
  return (
    <span className={cn('inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap', TONES[tone], className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
