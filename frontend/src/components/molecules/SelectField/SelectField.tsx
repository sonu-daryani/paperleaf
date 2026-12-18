import { cn } from '../../../utils/cn';
import { FieldShell } from '../FieldShell';

export interface SelectFieldOption {
  value: string | number;
  label: string;
}

export interface SelectFieldProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | number | null;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void;
  options: SelectFieldOption[];
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  containerClassName?: string;
}

export const SelectField = ({
  id,
  name,
  label,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
  error,
  helperText,
  required,
  disabled,
  containerClassName,
}: SelectFieldProps) => {
  const selectId = id || name;

  return (
    <FieldShell
      label={label}
      htmlFor={selectId}
      required={required}
      helperText={helperText}
      error={error}
      containerClassName={containerClassName}
    >
      <select
        id={selectId}
        name={name}
        className={cn('pl-input pl-select w-100', error && 'is-invalid')}
        value={value ?? ''}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        disabled={disabled}
      >
        {(placeholder || !required) && (
          <option value="">{placeholder ?? 'Select an option'}</option>
        )}
        {options.map((opt) => (
          <option key={String(opt.value)} value={String(opt.value)}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
};
