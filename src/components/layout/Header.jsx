import { Activity, Briefcase, CalendarClock, CircleCheckBig, Menu as MenuIcon, Plus, Search, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Menu, MenuItem } from '@/components/ui/Menu';
import { openOverlay } from '@/store/useUiStore';
import { Logo } from './Sidebar';

export function Header({ onOpenMenu }) {
  const navigate = useNavigate();
  return (
    <header className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-4 sm:px-8">
      <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open menu" onClick={onOpenMenu}><MenuIcon className="size-5!" /></Button>
      <div className="flex-1 lg:hidden"><Logo /></div>
      <button
        type="button"
        onClick={() => openOverlay('search')}
        className="hidden h-10 w-full max-w-sm items-center gap-2.5 rounded-control bg-hover px-3.5 text-ink-muted transition-colors hover:bg-line lg:flex"
      >
        <Search aria-hidden className="size-4" />
        <span className="flex-1 text-left">Search everything</span>
        <kbd className="rounded-chip border border-line-strong bg-surface px-1.5 py-0.5 font-sans text-xs">Ctrl K</kbd>
      </button>
      <div className="hidden flex-1 lg:block" />
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Search everything" onClick={() => openOverlay('search')}><Search className="size-5!" /></Button>
      <Menu
        label="Add something"
        trigger={<Button className="max-sm:size-10 max-sm:px-0"><Plus /><span className="max-sm:sr-only">Add new</span></Button>}
      >
        <MenuItem icon={Briefcase} onSelect={() => navigate('/applications/new')}>Application</MenuItem>
        <MenuItem icon={Activity} onSelect={() => openOverlay('activity')}>Activity</MenuItem>
        <MenuItem icon={CircleCheckBig} onSelect={() => openOverlay('task')}>Task or follow-up</MenuItem>
        <MenuItem icon={CalendarClock} onSelect={() => openOverlay('interview')}>Interview</MenuItem>
        <MenuItem icon={UserPlus} onSelect={() => openOverlay('contact')}>Contact</MenuItem>
      </Menu>
    </header>
  );
}
