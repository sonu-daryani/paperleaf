import type { ReactNode } from 'react';
import { cn } from '../../../utils/cn';

export interface FieldShellProps {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: ReactNode;
  containerClassName?: string;
}

/** Shared label, hint, and error chrome for all form fields. */
export const FieldShell = ({
  label,
  htmlFor,
  required,
  helperText,
  error,
  children,
  containerClassName,
}: FieldShellProps) => (
  <fieldset className={cn('pl-field', containerClassName)}>
    {label && (
      <label htmlFor={htmlFor} className="pl-field__label">
        {label}
        {required && <span className="pl-field__required" aria-hidden>*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p className="pl-field__error" role="alert">
        {error}
      </p>
    ) : (
      <p className={cn('pl-field__hint', !helperText && 'pl-field__hint--empty')}>{helperText}</p>
    )}
  </fieldset>
);
