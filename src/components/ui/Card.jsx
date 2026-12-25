import { cn } from '@/utils/cn';

export function Card({ as: Tag = 'section', className, ...props }) {
  return <Tag className={cn('min-w-0 rounded-card border border-line bg-surface', className)} {...props} />;
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn('flex min-h-9 items-start justify-between gap-4 px-5 pt-5', className)}>
      <div className="min-w-0">
        <h2 className="text-section font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-label text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
