import { Tabs as Primitive } from 'radix-ui';
import { cn } from '@/utils/cn';

export const Tabs = Primitive.Root;
export const TabPanel = (props) => <Primitive.Content className="focus-visible:outline-offset-8" {...props} />;

export function TabList({ tabs, label }) {
  return (
    <Primitive.List aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map(({ value, label: text, count, icon: Icon }) => (
        <Primitive.Trigger
          key={value}
          value={value}
          className="group -mb-px flex h-11 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:-outline-offset-2 data-[state=active]:border-primary data-[state=active]:text-ink"
        >
          {Icon && <Icon aria-hidden className="size-4" />}
          {text}
          {count > 0 && <Count>{count}</Count>}
        </Primitive.Trigger>
      ))}
    </Primitive.List>
  );
}

export const Count = ({ className, ...props }) => (
  <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-chip bg-hover px-1.5 text-xs font-semibold text-ink-soft tabular-nums', className)} {...props} />
);

/** Two to four mutually exclusive views, such as List and Board. */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 rounded-control bg-hover p-1">
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            'flex h-8 items-center gap-2 rounded-[7px] px-3 text-label font-semibold text-ink-muted transition-colors hover:text-ink',
            value === option && 'bg-surface text-ink shadow-control',
          )}
        >
          {Icon && <Icon aria-hidden className="size-4" />}
          {text}
        </button>
      ))}
    </div>
  );
}
