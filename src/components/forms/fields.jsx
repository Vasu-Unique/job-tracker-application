import { createContext, useContext, useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { cn } from '@/utils/cn';

/** Names of fields the extraction looked for and did not find. */
export const MissingFieldsContext = createContext(new Set());

export function Field({ name, label, hint, required, className, children }) {
  const id = useId();
  const { formState: { errors }, watch } = useFormContext();
  const missing = useContext(MissingFieldsContext).has(name);
  const value = watch(name);
  const notFound = missing && (Array.isArray(value) ? !value.length : !value);
  const error = errors[name]?.message;
  const describedBy = error || hint ? `${id}-help` : undefined;
  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-1.5 flex min-h-5 items-center justify-between gap-2">
        <label htmlFor={id} className="text-label font-medium text-ink-soft">
          {label}
          {required && <span aria-hidden className="text-ink-muted"> (required)</span>}
        </label>
        {notFound && <span className="rounded-chip bg-amber-soft px-1.5 py-0.5 text-xs font-semibold text-amber">Not found</span>}
      </div>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy, 'aria-required': required || undefined })}
      {(error || hint) && (
        <p id={describedBy} className={cn('mt-1.5 text-label', error ? 'text-red' : 'text-ink-muted')}>{error || hint}</p>
      )}
    </div>
  );
}

const split = ({ name, label, hint, required, className, ...rest }) => [{ name, label, hint, required, className }, rest];

export function TextField(props) {
  const [field, rest] = split(props);
  const { register } = useFormContext();
  return <Field {...field}>{(aria) => <Input {...aria} {...rest} {...register(field.name)} />}</Field>;
}

export function TextareaField(props) {
  const [field, rest] = split(props);
  const { register } = useFormContext();
  return <Field {...field}>{(aria) => <Textarea {...aria} {...rest} {...register(field.name)} />}</Field>;
}

export function SelectField({ onPick, ...props }) {
  const [field, rest] = split(props);
  const { control } = useFormContext();
  return (
    <Field {...field}>
      {(aria) => (
        <Controller
          control={control}
          name={field.name}
          render={({ field: { value, onChange, ref } }) => (
            <Select {...aria} {...rest} ref={ref} value={value} onValueChange={(next) => { onChange(next); onPick?.(next); }} />
          )}
        />
      )}
    </Field>
  );
}
