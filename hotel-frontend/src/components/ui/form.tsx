import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { useId } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

const FIELD_BASE =
  'w-full rounded-lg border border-line bg-surface text-ink placeholder:text-ink-subtle ' +
  'transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 ' +
  'disabled:opacity-60 disabled:bg-surface-2';

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
  htmlFor,
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">
          {label}
          {required ? <span className="text-danger ml-0.5">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ink-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(FIELD_BASE, 'h-10 px-3 text-sm', className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(FIELD_BASE, 'px-3 py-2 text-sm min-h-24 resize-y', className)} {...props} />;
}

export function Select({
  className,
  options,
  placeholder,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { options?: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <div className="relative">
      <select className={cn(FIELD_BASE, 'h-10 pl-3 pr-9 text-sm appearance-none cursor-pointer', className)} {...props}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
    </div>
  );
}

export function SearchInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-subtle" />
      <input className={cn(FIELD_BASE, 'h-10 pl-9 pr-3 text-sm')} type="search" {...props} />
    </div>
  );
}

export function Checkbox({
  label,
  className,
  description,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; description?: string }) {
  const id = useId();
  return (
    <label htmlFor={props.id ?? id} className={cn('flex items-start gap-2.5 cursor-pointer select-none', className)}>
      <span className="relative flex mt-0.5">
        <input id={props.id ?? id} type="checkbox" className="peer sr-only" {...props} />
        <span
          className={cn(
            'size-4.5 rounded border border-line-strong bg-surface transition-colors',
            'peer-checked:bg-brand peer-checked:border-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/30',
            'peer-checked:[&>svg]:opacity-100',
            'flex items-center justify-center',
          )}
        >
          <Check className="size-3 text-white opacity-0" strokeWidth={3} />
        </span>
      </span>
      {label ? (
        <span className="min-w-0">
          <span className="block text-sm text-ink">{label}</span>
          {description ? <span className="block text-xs text-ink-subtle">{description}</span> : null}
        </span>
      ) : null}
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={cn('inline-flex items-center gap-2.5', disabled ? 'opacity-60' : 'cursor-pointer')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 rounded-full transition-colors focus-ring shrink-0',
          checked ? 'bg-brand' : 'bg-surface-3',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-5.5' : 'translate-x-0.5',
          )}
        />
      </button>
      {label ? <span className="text-sm text-ink">{label}</span> : null}
    </label>
  );
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className={cn('inline-flex items-center gap-0.5 rounded-lg bg-surface-2 p-0.5 border border-line', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-md font-medium transition-colors focus-ring whitespace-nowrap',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === option.value ? 'bg-surface text-ink shadow-soft' : 'text-ink-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
