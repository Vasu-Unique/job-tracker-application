import { ArrowRightLeft, CalendarClock, CircleCheckBig, Globe, Mail, MessageSquareText, Phone } from 'lucide-react';
import { cn } from '@/utils/cn';

const LinkedInGlyph = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M4.5 9.5h3.2V20H4.5zM6.1 4.3a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM9.8 9.5h3.1v1.5c.5-.9 1.6-1.8 3.3-1.8 3.3 0 3.9 2.1 3.9 4.9V20h-3.2v-5.2c0-1.300 0-2.800-1.700-2.800s-2.100 1.300-2.100 2.700V20H9.800z" />
  </svg>
);

const ICONS = {
  email: Mail, linkedin: LinkedInGlyph, career_page: Globe, phone: Phone, other: MessageSquareText,
  status: ArrowRightLeft, interview: CalendarClock, task: CircleCheckBig,
};

export function ActivityIcon({ type, className }) {
  const Icon = ICONS[type] ?? MessageSquareText;
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-soft', className)}>
      <Icon aria-hidden className="size-4" />
    </span>
  );
}
