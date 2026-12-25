import { Building2, Check, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Field } from '@/components/forms/fields';
import { Input } from '@/components/ui/Input';
import { useJobStore } from '@/store/useJobStore';
import { cn } from '@/utils/cn';
import { normalise } from '@/utils/text';

/** Type to reuse a saved company, or enter a new name to create one on save. */
export function CompanyField({ name = 'companyName', ...field }) {
  const { control } = useFormContext();
  const companies = useJobStore((s) => s.companies);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  return (
    <Field name={name} {...field}>
      {(aria) => (
        <Controller
          control={control}
          name={name}
          render={({ field: { value, onChange, onBlur, ref } }) => {
            const query = normalise(value);
            const exact = companies.some((c) => normalise(c.name) === query);
            const matches = companies.filter((c) => normalise(c.name).includes(exact ? '' : query)).slice(0, 6);
            const expanded = open && matches.length > 0;
            const choose = (company) => { onChange(company.name); setOpen(false); };
            const onKeyDown = (event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (!expanded) return setOpen(true);
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setHighlight((highlight + step + matches.length) % matches.length);
              } else if (event.key === 'Enter' && expanded && matches[highlight]) {
                event.preventDefault();
                choose(matches[highlight]);
              } else if (event.key === 'Escape' && expanded) {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
              }
              return undefined;
            };
            return (
              <div className="relative">
                <Input
                  {...aria}
                  ref={ref}
                  icon={Building2}
                  role="combobox"
                  aria-expanded={expanded}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={expanded && matches[highlight] ? `${listId}-${highlight}` : undefined}
                  autoComplete="off"
                  value={value}
                  onChange={(e) => { onChange(e.target.value); setOpen(true); setHighlight(-1); }}
                  onClick={() => setOpen(true)}
                  onBlur={() => { setOpen(false); onBlur(); }}
                  onKeyDown={onKeyDown}
                />
                {expanded && (
                  <ul id={listId} role="listbox" aria-label="Saved companies" className="absolute inset-x-0 top-full z-20 mt-1.5 animate-fade rounded-card border border-line bg-surface p-1.5 shadow-menu">
                    {matches.map((company, i) => (
                      <li
                        key={company.id}
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={normalise(company.name) === query}
                        onMouseDown={(e) => { e.preventDefault(); choose(company); }}
                        onMouseEnter={() => setHighlight(i)}
                        className={cn('flex min-h-9 cursor-pointer items-center justify-between rounded-control px-3 py-1.5', i === highlight && 'bg-hover')}
                      >
                        {company.name}
                        {normalise(company.name) === query && <Check aria-hidden className="size-4 text-primary" />}
                      </li>
                    ))}
                  </ul>
                )}
                {query && !exact && !open && (
                  <p className="mt-1.5 flex items-center gap-1 text-label text-ink-muted"><Plus aria-hidden className="size-3.5" />New company, created when you save</p>
                )}
              </div>
            );
          }}
        />
      )}
    </Field>
  );
}
