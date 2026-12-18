import { cn } from '../../../utils/cn';
import { FormControlInput } from '../../atoms/FormControlInput';

export interface SecurityCodeFieldProps {
  id?: string;
  name?: string;
  label?: string;
  code: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  onRefresh?: () => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerClassName?: string;
}

export const SecurityCodeField = ({
  id = 'securityCode',
  name = 'securityCode',
  label = 'Security code',
  code,
  value,
  onChange,
  onBlur,
  onRefresh,
  error,
  helperText = 'Enter the 4-digit code shown on the right.',
  required,
  containerClassName,
}: SecurityCodeFieldProps) => {
  return (
    <fieldset className={cn('pl-field', containerClassName)}>
      {label && (
        <label htmlFor={id} className="pl-field__label">
          {label}
          {required && <span className="pl-field__required" aria-hidden>*</span>}
        </label>
      )}
      <div className={cn('pl-captcha', error && 'pl-captcha--invalid')}>
        <span className="pl-input-affix pl-input-affix--has-icon pl-captcha__input-wrap">
          <i className="ti ti-shield-check pl-input-affix__icon" aria-hidden />
          <FormControlInput
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="Enter code"
            value={value ?? ''}
            onChange={onChange}
            onBlur={onBlur}
            invalid={!!error}
            className="pl-input--with-icon"
            aria-describedby={error ? `${id}-error` : `${id}-hint`}
          />
        </span>
        <div className="pl-captcha__display" aria-hidden>
          <span className="pl-captcha__code">{code}</span>
        </div>
        <button
          type="button"
          className="pl-captcha__refresh"
          onClick={onRefresh}
          title="Generate new security code"
          aria-label="Generate new security code"
        >
          <i className="ti ti-refresh" aria-hidden />
        </button>
      </div>
      <p
        id={`${id}-hint`}
        className={cn('pl-field__hint', (error || !helperText) && 'pl-field__hint--empty')}
      >
        {!error ? helperText : '\u00a0'}
      </p>
      {error && (
        <p id={`${id}-error`} className="pl-field__error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};
