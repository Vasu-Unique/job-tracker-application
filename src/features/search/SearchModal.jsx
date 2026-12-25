import { Briefcase, Building2, CircleCheckBig, Search, UsersRound } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/ui/Overlay';
import { useApplicationRows } from '@/features/useOptions';
import { filterRows } from '@/services/applicationService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { cn } from '@/utils/cn';
import { normalise } from '@/utils/text';

export function SearchModal({ onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const rows = useApplicationRows();
  const { companies, contacts, tasks } = useJobStore.getState();

  const results = useMemo(() => {
    const q = normalise(query);
    if (!q) return [];
    const has = (...values) => normalise(values.join(' ')).includes(q);
    const go = (path) => () => { onClose(); navigate(path); };
    return [
      ...filterRows(rows, { query }).slice(0, 6).map((r) => ({ id: r.id, icon: Briefcase, title: r.title, meta: r.companyName, open: go(`/applications/${r.id}`) })),
      ...companies.filter((c) => has(c.name, c.industry)).slice(0, 4).map((c) => ({ id: c.id, icon: Building2, title: c.name, meta: 'Company', open: () => openOverlay('companyDetails', { id: c.id }) })),
      ...contacts.filter((c) => has(c.name, c.email, c.designation)).slice(0, 4).map((c) => ({ id: c.id, icon: UsersRound, title: c.name, meta: c.designation || 'Contact', open: () => openOverlay('contactDetails', { id: c.id }) })),
      ...tasks.filter((t) => !t.completed && has(t.title)).slice(0, 4).map((t) => ({ id: t.id, icon: CircleCheckBig, title: t.title, meta: 'Task', open: () => openOverlay('task', { task: t }) })),
    ];
  }, [query, rows, companies, contacts, tasks, navigate, onClose]);

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) setIndex((index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
    }
    if (event.key === 'Enter') results[index]?.open();
  };

  return (
    <Modal onClose={onClose} className="sm:top-[14vh] sm:translate-y-0">
      <Dialog.Title className="sr-only">Search everything</Dialog.Title>
      <Dialog.Description className="sr-only">Find applications, companies, contacts and tasks.</Dialog.Description>
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search aria-hidden className="size-5 text-ink-muted" />
        <input
          autoFocus
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={results[index] ? `result-${results[index].id}` : undefined}
          aria-label="Search everything"
          placeholder="Search applications, companies, contacts and tasks"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={onKeyDown}
          className="h-15 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-muted"
        />
      </div>
      <ul id="search-results" role="listbox" aria-label="Results" className="max-h-96 min-h-24 overflow-y-auto p-2">
        {results.map(({ id, icon: Icon, title, meta, open }, i) => (
          <li key={id} id={`result-${id}`} role="option" aria-selected={i === index} onClick={open} onMouseMove={() => setIndex(i)} className={cn('flex cursor-pointer items-center gap-3 rounded-control px-3 py-2.5', i === index && 'bg-hover')}>
            <Icon aria-hidden className="size-4 shrink-0 text-ink-muted" />
            <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
            <span className="truncate text-label text-ink-muted">{meta}</span>
          </li>
        ))}
      </ul>
      {!results.length && (
        <p className="-mt-20 px-5 pt-4 pb-10 text-center text-ink-muted">{query.trim() ? `Nothing matches "${query.trim()}".` : 'Start typing to search.'}</p>
      )}
    </Modal>
  );
}
