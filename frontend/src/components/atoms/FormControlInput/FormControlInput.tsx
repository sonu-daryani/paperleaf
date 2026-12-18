import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '../../../utils/cn';
import { formControlClass, inputInvalid } from '../../../lib/uiClasses';

export interface FormControlInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inputSize?: 'sm' | 'md';
  invalid?: boolean;
}

export const FormControlInput = forwardRef<HTMLInputElement, FormControlInputProps>(
  ({ className, inputSize = 'md', invalid, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        formControlClass,
        inputSize === 'sm' && 'form-control-sm h-9 min-h-9 text-[0.8125rem]',
        invalid && 'is-invalid',
        invalid && inputInvalid,
        className
      )}
      {...props}
    />
  )
);

FormControlInput.displayName = 'FormControlInput';
