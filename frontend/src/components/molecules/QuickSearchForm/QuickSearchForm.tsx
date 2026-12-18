import type { CSSProperties, FormEvent } from 'react';
import { cn } from '../../../utils/cn';
import { FormControlInput } from '../../atoms/FormControlInput';
import { Button } from '../../atoms/Button';

export interface QuickSearchFormProps {
  id: string;
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  showClear?: boolean;
  onClear: () => void;
  inputStyle?: CSSProperties;
  className?: string;
  formClassName?: string;
}

export function QuickSearchForm({
  id,
  label = 'Search:',
  placeholder,
  value,
  onChange,
  onSearch,
  showClear,
  onClear,
  inputStyle,
  className,
  formClassName,
}: QuickSearchFormProps) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch();
  }

  return (
    <div className={className}>
      <form className={cn('pl-inline-filter', formClassName)} onSubmit={handleSubmit}>
        <label htmlFor={id} className="form-label">
          {label}
        </label>
        <div className="pl-inline-filter__controls">
          <FormControlInput
            id={id}
            type="text"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            style={inputStyle}
          />
          <div className="pl-inline-filter__actions">
            <Button type="submit" variant="outlined" color="secondary" size="small">
              Go
            </Button>
            {showClear ? (
              <Button type="button" variant="link" size="small" onClick={onClear}>
                Clear
              </Button>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
