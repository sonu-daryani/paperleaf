import { Autocomplete as MuiAutocomplete, TextField, CircularProgress, Box, Chip } from '@mui/material';
import type { AutocompleteProps as MuiAutocompleteProps } from '@mui/material';
import { cn } from '../../../utils/cn';
import { FieldShell } from '../FieldShell';
import { plMuiAutocompleteSx } from '../../../utils/plMuiFieldSx';
import { useMemo, useRef } from 'react';
import { createListboxScrollHandler } from '../../../hooks/infiniteScrollUtils';

export interface AutocompleteOption<T = any> {
  value: string | number;
  label: string;
  description?: string;
  data?: T; // Optional original data object
}

export interface InfiniteScrollProps {
  hasMore: boolean;
  onLoadMore: () => void;
  loading?: boolean;
}

export interface AutocompleteProps<T = any> {
  options: AutocompleteOption<T>[];
  value: string | number | null | Array<string | number>;
  onChange: (value: any) => void;
  multiple?: boolean;
  label?: string;
  placeholder?: string;
  error?: string;
  className?: string;
  required?: boolean;
  helperText?: string;
  containerClassName?: string;
  labelProps?: any;
  disabled?: boolean;
  loading?: boolean;
  filterOptions?: MuiAutocompleteProps<AutocompleteOption<T>, false, false, false>['filterOptions'];
  inputValue?: string;
  /** Third arg is MUI reason: 'input' | 'reset' | 'clear' | 'blur' | ... */
  onInputChange?: (value: string, reason?: string) => void;
  getOptionLabel?: (option: AutocompleteOption<T> | string) => string;
  isOptionEqualToValue?: (option: AutocompleteOption<T>, value: AutocompleteOption<T>) => boolean;
  infiniteScroll?: InfiniteScrollProps;
  /** Override input id (e.g. when label is rendered outside FieldShell) */
  inputId?: string;
}

export const Autocomplete = <T,>({
  options,
  value,
  onChange,
  multiple = false,
  label,
  placeholder = 'Select an option',
  error,
  className,
  required,
  helperText,
  containerClassName,
  disabled = false,
  loading = false,
  filterOptions,
  inputValue,
  onInputChange,
  getOptionLabel,
  isOptionEqualToValue,
  infiniteScroll,
  inputId,
}: AutocompleteProps<T>) => {
  const listboxRef = useRef<HTMLUListElement | null>(null);

  // Find the selected option object
  const selectedOption = multiple
    ? Array.isArray(value)
      ? options.filter((opt) => value.includes(opt.value))
      : []
    : value !== null && value !== undefined && value !== '' && !Array.isArray(value)
      ? options.find((opt) => String(opt.value) === String(value)) || null
      : null;

  const handleChange = (
    _event: React.SyntheticEvent,
    newValue: AutocompleteOption<T> | AutocompleteOption<T>[] | null
  ) => {
    if (multiple) {
      const selected = Array.isArray(newValue) ? newValue.map((item) => item.value) : [];
      onChange(selected);
      return;
    }
    onChange(!Array.isArray(newValue) ? (newValue?.value ?? null) : null);
  };

  const defaultGetOptionLabel = (option: AutocompleteOption<T> | string): string => {
    if (option == null) return '';
    if (typeof option === 'string') return option;
    const label = option.label;
    if (label != null && label !== '') return String(label);
    if (option.value != null && option.value !== '') return String(option.value);
    return '';
  };

  const defaultIsOptionEqualToValue = (
    option: AutocompleteOption<T>,
    value: AutocompleteOption<T>
  ): boolean => {
    if (option == null || value == null) return option === value;
    return String(option.value) === String(value.value);
  };

  const defaultFilterOptions: NonNullable<typeof filterOptions> = (opts, state) => {
    const input = (state.inputValue ?? '').toLowerCase();
    return opts.filter((opt) => {
      if (opt == null) return false;
      return defaultGetOptionLabel(opt).toLowerCase().includes(input);
    });
  };

  const listboxScrollHandler = useMemo(
    () =>
      infiniteScroll
        ? createListboxScrollHandler({
            hasMore: infiniteScroll.hasMore,
            loadMore: infiniteScroll.onLoadMore,
            loading: !!infiniteScroll.loading,
          })
        : undefined,
    [infiniteScroll]
  );

  const fieldId = inputId ?? `autocomplete-${label?.replace(/\s+/g, '-').toLowerCase() ?? 'field'}`;

  return (
    <FieldShell
      label={label}
      htmlFor={fieldId}
      required={required}
      helperText={helperText}
      error={error}
      containerClassName={cn('pl-field--autocomplete', containerClassName)}
    >
      <MuiAutocomplete<AutocompleteOption<T>, boolean, false, false>
          id={fieldId}
          className={cn('pl-autocomplete w-100', className)}
          multiple={multiple}
          value={selectedOption as AutocompleteOption<T> | AutocompleteOption<T>[] | null}
          onChange={handleChange}
          inputValue={inputValue}
          onInputChange={(_event, newInputValue, reason) => onInputChange?.(newInputValue, reason)}
          options={options}
          loading={loading || infiniteScroll?.loading}
          disabled={disabled}
          getOptionLabel={getOptionLabel || defaultGetOptionLabel}
          isOptionEqualToValue={isOptionEqualToValue || defaultIsOptionEqualToValue}
          filterOptions={filterOptions ?? (onInputChange ? (x) => x : defaultFilterOptions)}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder={placeholder}
              error={!!error}
              size="medium"
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loading || infiniteScroll?.loading ? (
                      <CircularProgress color="inherit" size={20} />
                    ) : null}
                    {params.InputProps.endAdornment}
                  </>
                ),
              }}
            />
          )}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                {...getTagProps({ index })}
                key={`${String(option.value)}-${index}`}
                label={option.label}
                size="small"
              />
            ))
          }
          componentsProps={{
            popper: {
              modifiers: [
                {
                  name: 'offset',
                  options: {
                    offset: [0, 8],
                  },
                },
              ],
            },
          }}
          ListboxProps={{
            ref: listboxRef,
            onScroll: listboxScrollHandler,
            style: { maxHeight: '300px' },
          }}
          renderOption={(props, option, state) => {
            const isLastOption = state.index === options.length - 1;
            return (
              <>
                <li {...props} key={option.value}>
                  <div>
                    <div className="font-medium">{option.label}</div>
                    {option.description && (
                      <div className="text-xs text-gray-500">{option.description}</div>
                    )}
                  </div>
                </li>
                {isLastOption && infiniteScroll && infiniteScroll.hasMore && infiniteScroll.loading && (
                  <li key="loading-more" style={{ listStyle: 'none' }}>
                    <Box className="flex justify-center items-center py-2">
                      <CircularProgress size={20} />
                      <span className="ml-2 text-sm text-gray-500">Loading more...</span>
                    </Box>
                  </li>
                )}
              </>
            );
          }}
          sx={plMuiAutocompleteSx}
        />
    </FieldShell>
  );
};
