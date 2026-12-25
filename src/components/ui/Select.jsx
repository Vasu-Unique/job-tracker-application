import { Check, ChevronDown } from 'lucide-react';
import { Select as Primitive } from 'radix-ui';
import { cn } from '@/utils/cn';

const NONE = '__none__';

/** `emptyLabel` adds a first option that maps to an empty value. */
export function Select({
  value, onValueChange, options, placeholder = 'Select', emptyLabel, icon: Icon, className, size = 'md', ...props
}) {
  const items = emptyLabel ? [{ value: NONE, label: emptyLabel }, ...options] : options;
  // Without an empty option the trigger shows its placeholder instead.
  const current = value || (emptyLabel ? NONE : '');
  return (
    <Primitive.Root value={current} onValueChange={(next) => onValueChange(next === NONE ? '' : next)}>
      <Primitive.Trigger
        className={cn(
          'flex w-full items-center gap-2.5 rounded-control border border-line-strong bg-surface text-left text-base shadow-control transition-colors hover:border-ink-muted/50 focus-visible:border-primary aria-invalid:border-red data-[placeholder]:text-ink-muted sm:text-sm',
          size === 'md' ? 'h-11 px-3.5' : 'h-10 px-3 font-medium',
          className,
        )}
        {...props}
      >
        {Icon && <Icon aria-hidden className="size-4 shrink-0 text-ink-muted" />}
        <span className="min-w-0 flex-1 truncate"><Primitive.Value placeholder={placeholder} /></span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-ink-muted" />
      </Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          position="popper"
          sideOffset={6}
          className="z-60 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) animate-fade overflow-hidden rounded-card border border-line bg-surface p-1.5 shadow-menu"
        >
          <Primitive.Viewport>
            {items.map((option) => (
              <Primitive.Item
                key={option.value}
                value={option.value}
                className="flex min-h-9 cursor-pointer items-center gap-2 rounded-control py-1.5 pr-2.5 pl-3 text-sm outline-none select-none data-[highlighted]:bg-hover"
              >
                <span className="flex-1"><Primitive.ItemText>{option.label}</Primitive.ItemText></span>
                <Primitive.ItemIndicator><Check className="size-4 text-primary" /></Primitive.ItemIndicator>
              </Primitive.Item>
            ))}
          </Primitive.Viewport>
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
