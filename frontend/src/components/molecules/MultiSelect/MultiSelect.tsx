import { Autocomplete as MuiAutocomplete, TextField, FormControl, FormHelperText, Chip } from '@mui/material';
import { cn } from '../../../utils/cn';
import { Label } from '../../atoms/Label';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface MultiSelectProps {
  options: SelectOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  className?: string;
  required?: boolean;
  helperText?: string;
}

export const MultiSelect = ({
  options,
  selectedValues,
  onChange,
  label,
  placeholder = 'Select items',
  error,
  className,
  required,
  helperText,
}: MultiSelectProps) => {
  // Convert selected values to option objects
  const selectedOptions = options.filter((opt) => selectedValues.includes(opt.value));

  const handleChange = (
    _event: React.SyntheticEvent,
    newValue: SelectOption[]
  ) => {
    onChange(newValue.map((opt) => opt.value));
  };

  return (
    <div className={cn('mb-4', className)}>
      {label && (
        <Label required={required}>
          {label}
        </Label>
      )}
      <FormControl
        fullWidth
        error={!!error}
        required={required}
        className="font-sans"
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: '8px',
            fontSize: '14px',
          },
          '& .MuiInputLabel-root': {
            fontSize: '14px',
          },
          '& .MuiFormHelperText-root': {
            fontSize: '0.875rem',
          },
        }}
      >
        <MuiAutocomplete<SelectOption, true, false, false>
          multiple
          value={selectedOptions}
          onChange={handleChange}
          options={options}
          getOptionLabel={(option) => (typeof option === 'string' ? option : option.label)}
          isOptionEqualToValue={(option, value) => option.value === value.value}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={selectedValues.length === 0 ? placeholder : ''}
              error={!!error}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  fontSize: '14px',
                },
                '& .MuiInputBase-input': {
                  padding: '0.8rem 0.75rem',
                  fontSize: '14px',
                },
              }}
            />
          )}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                {...getTagProps({ index })}
                key={option.value}
                label={option.label}
                size="small"
                sx={{
                  fontSize: '0.75rem',
                  height: '24px',
                }}
              />
            ))
          }
          renderOption={(props, option) => (
            <li {...props} key={option.value}>
              <div>
                <div className="font-medium">{option.label}</div>
                {option.description && (
                  <div className="text-xs text-gray-500">{option.description}</div>
                )}
              </div>
            </li>
          )}
          sx={{
            '& .MuiAutocomplete-inputRoot': {
              padding: '0.2rem 0.5rem !important',
              minHeight: 'auto',
              '&.Mui-focused': {
                padding: '0.2rem 0.5rem !important',
              },
            },
            '& .MuiAutocomplete-input': {
              padding: '0.6rem 0.25rem !important',
              fontSize: '14px',
            },
            '& .MuiAutocomplete-tag': {
              margin: '0.1rem 0.25rem',
              height: '24px',
            },
          }}
        />
        {(error || helperText) && (
          <FormHelperText>{error || helperText}</FormHelperText>
        )}
      </FormControl>
    </div>
  );
};
