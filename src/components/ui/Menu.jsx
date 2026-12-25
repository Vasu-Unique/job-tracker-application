import { MoreHorizontal } from 'lucide-react';
import { DropdownMenu as Primitive } from 'radix-ui';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export function Menu({ trigger, children, align = 'end', label }) {
  return (
    // Not modal, so a dialog opened from a menu item takes focus cleanly.
    <Primitive.Root modal={false}>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          aria-label={label}
          className="z-60 min-w-48 animate-fade rounded-card border border-line bg-surface p-1.5 shadow-menu"
        >
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}

export function MenuItem({ icon: Icon, danger, className, children, ...props }) {
  return (
    <Primitive.Item
      className={cn(
        'flex min-h-9 cursor-pointer items-center gap-2.5 rounded-control px-3 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-hover',
        danger && 'text-red data-[highlighted]:bg-red-soft',
        className,
      )}
      {...props}
    >
      {Icon && <Icon aria-hidden className={cn('size-4', danger ? 'text-red' : 'text-ink-muted')} />}
      {children}
    </Primitive.Item>
  );
}

export const MenuLabel = (props) => <Primitive.Label className="px-3 py-1.5 text-xs font-medium text-ink-muted" {...props} />;
export const MenuSeparator = () => <Primitive.Separator className="my-1.5 h-px bg-line" />;

export function RowMenu({ label, children }) {
  return (
    <Menu
      label={label}
      trigger={<Button variant="ghost" size="icon-sm" aria-label={label}><MoreHorizontal /></Button>}
    >
      {children}
    </Menu>
  );
}
