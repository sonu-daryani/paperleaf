import type { FormHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../../utils/cn';

export interface FormProps extends FormHTMLAttributes<HTMLFormElement> {
  children: ReactNode;
  /** Vertical gap between fields (default spacing). */
  layout?: 'default' | 'compact';
}

/** Standard form wrapper — applies consistent field spacing app-wide. */
export const Form = ({ children, className, layout = 'default', ...props }: FormProps) => (
  <form
    className={cn('pl-form', layout === 'compact' && 'pl-form--compact', className)}
    {...props}
  >
    {children}
  </form>
);
