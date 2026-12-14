import {
    forwardRef,
    type InputHTMLAttributes,
    type ReactNode,
    type SelectHTMLAttributes,
    type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/format';

const baseField =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

interface FieldWrapperProps {
    label?: string;
    htmlFor?: string;
    error?: string;
    hint?: string;
    required?: boolean;
    children: ReactNode;
    className?: string;
}

export function Field({ label, htmlFor, error, hint, required, children, className }: FieldWrapperProps) {
    return (
        <div className={cn('space-y-1.5', className)}>
            {label && (
                <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700">
                    {label}
                    {required && <span className="ml-1 text-rose-500">*</span>}
                </label>
            )}
            {children}
            {error ? (
                <p className="text-xs font-medium text-rose-600">{error}</p>
            ) : hint ? (
                <p className="text-xs text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
    icon?: ReactNode;
    rightElement?: ReactNode;
    wrapperClassName?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
    { label, error, hint, icon, rightElement, className, wrapperClassName, id, required, ...props },
    ref,
) {
    const inputId = id ?? props.name;

    return (
        <Field
            label={label}
            htmlFor={inputId}
            error={error}
            hint={hint}
            required={required}
            className={wrapperClassName}
        >
            <div className="relative">
                {icon && (
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                        {icon}
                    </span>
                )}
                <input
                    ref={ref}
                    id={inputId}
                    className={cn(baseField, 'h-11', Boolean(icon) && 'pl-10', Boolean(rightElement) && 'pr-12', className)}
                    {...props}
                />
                {rightElement && (
                    <span className="absolute right-2 top-1/2 -translate-y-1/2">{rightElement}</span>
                )}
            </div>
        </Field>
    );
});

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    hint?: string;
    wrapperClassName?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
    { label, error, hint, className, wrapperClassName, id, required, ...props },
    ref,
) {
    const inputId = id ?? props.name;

    return (
        <Field
            label={label}
            htmlFor={inputId}
            error={error}
            hint={hint}
            required={required}
            className={wrapperClassName}
        >
            <textarea
                ref={ref}
                id={inputId}
                className={cn(baseField, 'min-h-24 py-2.5', className)}
                {...props}
            />
        </Field>
    );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    hint?: string;
    wrapperClassName?: string;
    options: { value: string | number; label: string }[];
    placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
    { label, error, hint, className, wrapperClassName, id, required, options, placeholder, ...props },
    ref,
) {
    const inputId = id ?? props.name;

    return (
        <Field
            label={label}
            htmlFor={inputId}
            error={error}
            hint={hint}
            required={required}
            className={wrapperClassName}
        >
            <select
                ref={ref}
                id={inputId}
                className={cn(baseField, 'h-11 cursor-pointer appearance-none pr-9', className)}
                style={{
                    backgroundImage:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
                    backgroundPosition: 'right 0.75rem center',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: '1.1rem',
                }}
                {...props}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </Field>
    );
});

interface CheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    description?: string;
}

export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
    const inputId = id ?? props.name;

    return (
        <label
            htmlFor={inputId}
            className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300',
                className,
            )}
        >
            <input
                id={inputId}
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                {...props}
            />
            <span>
                <span className="block text-sm font-semibold text-slate-700">{label}</span>
                {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
            </span>
        </label>
    );
}

export { Input, Textarea, Select };
