import { X } from 'lucide-react';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Field } from '@/components/forms/fields';
import { normalise } from '@/utils/text';

export function SkillsField({ name = 'skills', ...field }) {
  const { control } = useFormContext();
  const [draft, setDraft] = useState('');
  return (
    <Field name={name} hint="Press Enter or a comma to add each skill." {...field}>
      {(aria) => (
        <Controller
          control={control}
          name={name}
          render={({ field: { value, onChange } }) => {
            const add = (text) => {
              const fresh = text.split(',').map((s) => s.trim()).filter(Boolean)
                .filter((s, i, all) => all.findIndex((x) => normalise(x) === normalise(s)) === i)
                .filter((s) => !value.some((v) => normalise(v) === normalise(s)));
              if (fresh.length) onChange([...value, ...fresh]);
              setDraft('');
            };
            return (
              <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-control border border-line-strong bg-surface p-1.5 shadow-control outline-primary/25 focus-within:border-primary focus-within:outline-2">
                {value.map((skill) => (
                  <span key={skill} className="flex h-7.5 items-center gap-0.5 rounded-chip bg-hover pl-2.5 text-label font-medium">
                    {skill}
                    <button type="button" aria-label={`Remove ${skill}`} onClick={() => onChange(value.filter((s) => s !== skill))} className="flex size-7 items-center justify-center rounded-chip text-ink-muted hover:text-ink">
                      <X aria-hidden className="size-3.5" />
                    </button>
                  </span>
                ))}
                <input
                  {...aria}
                  value={draft}
                  placeholder={value.length ? 'Add another' : 'Figma, user research'}
                  onChange={(e) => (e.target.value.includes(',') ? add(e.target.value) : setDraft(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && draft.trim()) { e.preventDefault(); add(draft); }
                    if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
                  }}
                  onBlur={() => draft.trim() && add(draft)}
                  className="h-7.5 min-w-32 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-ink-muted sm:text-sm"
                />
              </div>
            );
          }}
        />
      )}
    </Field>
  );
}
