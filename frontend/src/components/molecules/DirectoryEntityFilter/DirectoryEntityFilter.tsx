/**
 * Paginated branch / subcentre filter for list pages (infinite scroll in dropdown).
 */
import { useEffect, useMemo, useState } from 'react';
import { Autocomplete, type AutocompleteOption } from '../Autocomplete';
import { toAutocompleteInfiniteScrollProps } from '../../../hooks/useInfiniteScroll';
import {
  useDirectoryBranchesInfiniteScroll,
  useDirectorySubcentresInfiniteScroll,
  mapBranchesToAutocompleteOptions,
  mapSubcentresToAutocompleteOptions,
} from '../../../hooks/useDirectoryInfiniteScroll';
import { cn } from '../../../utils/cn';

export type DirectoryEntityFilterKind = 'branch' | 'subcentre';

export interface DirectoryEntityFilterProps {
  kind: DirectoryEntityFilterKind;
  label: string;
  allLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  enabled?: boolean;
  /** When filtering branches, limit to this subcentre id */
  subCentreFilter?: string;
  /** Locked / single-entity mode: skip API scroll */
  fixedOptions?: { value: string; label: string }[];
  id?: string;
  className?: string;
}

export function DirectoryEntityFilter({
  kind,
  label,
  allLabel,
  value,
  onChange,
  disabled = false,
  enabled = true,
  subCentreFilter,
  fixedOptions,
  id,
  className,
}: DirectoryEntityFilterProps) {
  const [search, setSearch] = useState('');
  const useInfinite = !fixedOptions || fixedOptions.length > 1;

  const branchesScroll = useDirectoryBranchesInfiniteScroll({
    subCentreId: subCentreFilter,
    search,
    enabled: enabled && useInfinite && kind === 'branch',
    dependencies: [kind],
  });

  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    search,
    enabled: enabled && useInfinite && kind === 'subcentre',
    dependencies: [kind],
  });

  const scroll = kind === 'branch' ? branchesScroll : subcentresScroll;

  useEffect(() => {
    if (!fixedOptions || fixedOptions.length !== 1) return;
    const only = fixedOptions[0];
    if (only.value && value !== only.value) {
      onChange(only.value);
    }
    // onChange intentionally omitted — parent handlers are often inline
  }, [fixedOptions, value]);

  const allOption: AutocompleteOption = { value: '', label: allLabel };

  const baseOptions: AutocompleteOption[] = useMemo(() => {
    if (fixedOptions?.length) {
      const hasAll = fixedOptions.some((o) => o.value === '');
      const base = hasAll ? fixedOptions : [allOption, ...fixedOptions];
      return base.map((o) => ({
        value: o.value,
        label: o.label ?? String(o.value ?? ''),
      }));
    }
    if (kind === 'branch') {
      return mapBranchesToAutocompleteOptions(branchesScroll.data, allOption);
    }
    return mapSubcentresToAutocompleteOptions(subcentresScroll.data, allOption);
  }, [fixedOptions, kind, branchesScroll.data, subcentresScroll.data, allLabel]);

  /** Keep MUI value stable when the selected id is not in the current infinite-scroll page. */
  const options: AutocompleteOption[] = useMemo(() => {
    if (!value) return baseOptions;
    if (baseOptions.some((o) => String(o.value) === String(value))) return baseOptions;
    const stubLabel = search.trim() || 'Selected';
    return [...baseOptions, { value, label: stubLabel }];
  }, [baseOptions, value, search]);

  const autocompleteValue = value === '' ? null : value;

  const handleAutocompleteChange = (v: string | number | null) => {
    const next = v == null || v === '' ? '' : String(v);
    onChange(next);
    if (next === '') {
      setSearch('');
      return;
    }
    const opt = options.find((o) => String(o.value) === next);
    if (opt) setSearch(opt.label);
  };

  const handleInputChange = (input: string, reason?: string) => {
    if (reason === 'clear') {
      setSearch('');
      onChange('');
      return;
    }
    if (reason === 'reset') {
      setSearch(input);
      return;
    }
    setSearch(input);
    if (reason === 'input' && value !== '') {
      onChange('');
    }
  };

  const controlSearchInput = useInfinite && value === '';

  if (!enabled) return null;

  const inputId = id ?? `directory-entity-${kind}`;

  return (
    <div
      className={cn('pl-inline-filter pl-inline-filter--directory-entity', className)}
    >
      <label htmlFor={inputId} className="form-label">
        {label}
      </label>
      <div className="pl-inline-filter__controls pl-inline-filter__controls--autocomplete">
        <Autocomplete
          inputId={inputId}
          value={autocompleteValue}
          onChange={handleAutocompleteChange}
          options={options}
          placeholder={allLabel}
          disabled={disabled}
          containerClassName="mb-0 pl-field--autocomplete-inline"
          loading={useInfinite && scroll.loading}
          inputValue={controlSearchInput ? search : undefined}
          onInputChange={controlSearchInput ? handleInputChange : undefined}
          infiniteScroll={useInfinite ? toAutocompleteInfiniteScrollProps(scroll) : undefined}
        />
      </div>
    </div>
  );
}
