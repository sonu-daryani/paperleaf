import { cn } from '../../../utils/cn';
import { FieldShell } from '../FieldShell';
import type { SelectFieldOption } from '../SelectField';

export interface RadioGroupFieldProps {
  name: string;
  label?: string;
  value?: string | number | null;
  onChange?: (value: string | number) => void;
  options: SelectFieldOption[];
  direction?: 'row' | 'column';
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  containerClassName?: string;
}

export const RadioGroupField = ({
  name,
  label,
  value,
  onChange,
  options,
  direction = 'row',
  error,
  helperText,
  required,
  disabled,
  containerClassName,
}: RadioGroupFieldProps) => (
  <FieldShell
    label={label}
    required={required}
    helperText={helperText}
    error={error}
    containerClassName={containerClassName}
  >
    <ul
      className={cn(
        'pl-radio-group',
        direction === 'column' ? 'pl-radio-group--column' : 'pl-radio-group--row'
      )}
      role="radiogroup"
      aria-invalid={!!error}
    >
      {options.map((opt) => {
        const optId = `${name}-${opt.value}`;
        const checked = String(value ?? '') === String(opt.value);
        return (
          <li key={String(opt.value)} className="pl-radio">
            <input
              type="radio"
              id={optId}
              name={name}
              className="pl-radio__input"
              checked={checked}
              disabled={disabled}
              onChange={() => onChange?.(opt.value)}
            />
            <label htmlFor={optId} className="pl-radio__label">
              {opt.label}
            </label>
          </li>
        );
      })}
    </ul>
  </FieldShell>
);
