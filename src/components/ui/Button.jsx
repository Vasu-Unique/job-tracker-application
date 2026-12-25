import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/utils/cn';

export const buttonStyles = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white shadow-control hover:bg-primary-hover',
        secondary: 'border border-line-strong bg-surface text-ink shadow-control hover:bg-hover',
        ghost: 'text-ink-soft hover:bg-hover hover:text-ink',
        soft: 'bg-hover text-ink-soft hover:bg-line hover:text-ink',
        link: 'h-auto! px-0! text-primary hover:text-primary-hover hover:underline underline-offset-4',
        danger: 'bg-red text-white shadow-control hover:brightness-90',
      },
      size: {
        md: 'h-10 px-4 text-sm',
        sm: 'h-8 px-3 text-label',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export function Button({ variant, size, asChild, className, type = 'button', ...props }) {
  const Component = asChild ? Slot.Root : 'button';
  return <Component {...(asChild ? {} : { type })} className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}
