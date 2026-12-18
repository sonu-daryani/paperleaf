/** Shared MUI outlined-input styles aligned with `.pl-input`. */
export const plMuiOutlinedInputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px',
    fontSize: 'var(--pl-control-font-size)',
    minHeight: 'var(--pl-control-height)',
    backgroundColor: '#fff',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    '& fieldset': {
      borderColor: '#e2e8f0',
      borderWidth: '1.5px',
    },
    '&:hover fieldset': {
      borderColor: '#cbd5e1',
    },
    '&.Mui-focused fieldset': {
      borderColor: 'var(--color-primary)',
      borderWidth: '1.5px',
    },
    '&.Mui-focused': {
      boxShadow: '0 0 0 3px rgba(13, 122, 95, 0.15)',
    },
    '&.Mui-error fieldset': {
      borderColor: 'var(--color-danger)',
    },
    '&.Mui-error.Mui-focused': {
      boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.12)',
    },
  },
  '& .MuiInputBase-input': {
    padding: 'var(--pl-control-padding-y) var(--pl-control-padding-x)',
    fontSize: 'var(--pl-control-font-size)',
    lineHeight: 1.25,
  },
  '& .MuiFormHelperText-root': {
    display: 'none',
  },
} as const;

export const plMuiAutocompleteSx = {
  ...plMuiOutlinedInputSx,
  '& .MuiAutocomplete-inputRoot': {
    padding: '0 !important',
    minHeight: 'var(--pl-control-height)',
  },
  '& .MuiAutocomplete-input': {
    padding: '0.625rem 0.875rem !important',
  },
  '& .MuiAutocomplete-endAdornment': {
    right: '0.5rem',
  },
} as const;
