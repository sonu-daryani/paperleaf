import { useState } from 'react';
import { cn } from '../../../utils/cn';
import { FormControlInput } from '../../atoms/FormControlInput';
import { FieldShell } from '../FieldShell';

export interface FormFieldProps {
  label?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'textarea' | 'date' | 'search';
  value?: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: string;
  max?: string;
  name?: string;
  id?: string;
  autoComplete?: string;
  showPasswordToggle?: boolean;
  leadingIcon?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  rows?: number;
}

export const FormField = ({
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  helperText,
  containerClassName,
  className,
  required,
  disabled,
  autoFocus,
  minLength,
  maxLength,
  min,
  max,
  name,
  id,
  autoComplete,
  showPasswordToggle = false,
  leadingIcon,
  onKeyDown,
  rows = 4,
}: FormFieldProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const isTextarea = type === 'textarea';
  const isPasswordWithToggle = type === 'password' && showPasswordToggle;
  const isDate = type === 'date';
  const inputType = isPasswordWithToggle ? (showPassword ? 'text' : 'password') : isDate ? 'date' : type;
  const inputId = id || name;
  const dateValue = isDate && value != null ? String(value).slice(0, 10) : '';
  const iconClass = leadingIcon?.startsWith('ti-') ? leadingIcon : leadingIcon ? `ti-${leadingIcon}` : undefined;

  const renderInput = () => {
    if (isTextarea) {
      return (
        <textarea
          id={inputId}
          name={name}
          value={value ?? ''}
          onChange={onChange}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={cn('pl-input pl-textarea', error && 'is-invalid', className)}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          minLength={minLength}
          maxLength={maxLength}
          rows={rows}
        />
      );
    }

    const input = (
      <FormControlInput
        id={inputId}
        name={name}
        type={inputType}
        value={isDate ? dateValue : (value ?? '')}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        className={cn(iconClass && 'pl-input--with-icon', className)}
        invalid={!!error}
        required={required}
        disabled={disabled}
        autoFocus={autoFocus}
        minLength={minLength}
        maxLength={maxLength}
        min={min}
        max={max}
        autoComplete={autoComplete}
      />
    );

    if (isPasswordWithToggle) {
      return (
        <span className={cn('pl-input-affix', iconClass && 'pl-input-affix--has-icon')}>
          {iconClass && <i className={cn('ti', iconClass, 'pl-input-affix__icon')} aria-hidden />}
          {input}
          <button
            type="button"
            className="pl-input-affix__action"
            onClick={() => setShowPassword((p) => !p)}
            title={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            <i className={cn('ti', showPassword ? 'ti-eye-off' : 'ti-eye')} aria-hidden />
          </button>
        </span>
      );
    }

    if (iconClass) {
      return (
        <span className="pl-input-affix pl-input-affix--has-icon">
          <i className={cn('ti', iconClass, 'pl-input-affix__icon')} aria-hidden />
          {input}
        </span>
      );
    }

    return input;
  };

  return (
    <FieldShell
      label={label}
      htmlFor={inputId}
      required={required}
      helperText={helperText}
      error={error}
      containerClassName={containerClassName}
    >
      {renderInput()}
    </FieldShell>
  );
};
