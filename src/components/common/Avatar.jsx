import { cn } from '@/utils/cn';
import { initials } from '@/utils/text';

/** Square for companies, round for people. */
export function Avatar({ name, round, size = 'md', className }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-line bg-subtle font-semibold text-ink-soft',
        round ? 'rounded-full' : 'rounded-control',
        { sm: 'size-7 text-[11px]', md: 'size-9 text-xs', lg: 'size-12 text-base' }[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
