import { Activity, Briefcase, Building2, CalendarClock, CircleCheckBig, LayoutDashboard, Settings, UsersRound } from 'lucide-react';

export const NAVIGATION = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/applications', label: 'Applications', icon: Briefcase },
      { to: '/companies', label: 'Companies', icon: Building2 },
      { to: '/contacts', label: 'Contacts', icon: UsersRound },
    ],
  },
  {
    label: 'Management',
    items: [
      { to: '/activities', label: 'Activities', icon: Activity },
      { to: '/tasks', label: 'Follow-ups & Tasks', icon: CircleCheckBig, badge: 'due' },
      { to: '/interviews', label: 'Interviews', icon: CalendarClock },
    ],
  },
  { label: 'Preferences', items: [{ to: '/settings', label: 'Settings', icon: Settings }] },
];
