import { Check } from 'lucide-react';
import { Checkbox as Primitive } from 'radix-ui';
import { cn } from '@/utils/cn';

/** The visible box is 20px; the pseudo-element extends the touch area to 44px. */
export function Checkbox({ className, ...props }) {
  return (
    <Primitive.Root
      className={cn(
        'relative flex size-5 shrink-0 items-center justify-center rounded-chip border border-ink-muted/60 bg-surface transition-colors after:absolute after:-inset-3 hover:border-primary data-[state=checked]:border-primary data-[state=checked]:bg-primary',
        className,
      )}
      {...props}
    >
      <Primitive.Indicator><Check strokeWidth={3} className="size-3.5 text-white" /></Primitive.Indicator>
    </Primitive.Root>
  );
}
