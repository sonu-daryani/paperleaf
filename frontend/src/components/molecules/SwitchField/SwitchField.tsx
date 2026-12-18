import { cn } from '../../../utils/cn';
import { FieldShell } from '../FieldShell';

export interface SwitchFieldProps {
  id?: string;
  name?: string;
  label?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  onBlur?: () => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  containerClassName?: string;
  labelPlacement?: 'start' | 'end';
}

export const SwitchField = ({
  id,
  name,
  label,
  checked = false,
  onChange,
  onBlur,
  error,
  helperText,
  required,
  disabled,
  containerClassName,
  labelPlacement = 'end',
}: SwitchFieldProps) => {
  const inputId = id || name;

  return (
    <FieldShell
      helperText={helperText}
      error={error}
      containerClassName={cn('pl-field--switch', containerClassName)}
    >
      <label
        htmlFor={inputId}
        className={cn(
          'pl-switch',
          labelPlacement === 'start' && 'pl-switch--label-start',
          disabled && 'pl-switch--disabled'
        )}
      >
        {labelPlacement === 'start' && label && (
          <span className="pl-switch__text">
            {label}
            {required && <span className="pl-field__required" aria-hidden>*</span>}
          </span>
        )}
        <input
          id={inputId}
          name={name}
          type="checkbox"
          role="switch"
          className="pl-switch__input"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          onBlur={onBlur}
          aria-checked={checked}
        />
        <span className="pl-switch__track" aria-hidden />
        {labelPlacement === 'end' && label && (
          <span className="pl-switch__text">
            {label}
            {required && <span className="pl-field__required" aria-hidden>*</span>}
          </span>
        )}
      </label>
    </FieldShell>
  );
};
