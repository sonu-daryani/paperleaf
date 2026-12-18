import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * String filter state synced to a single URL query param (survives refresh / share link).
 */
export function useUrlQueryState(
  key: string,
  defaultValue = ''
): [string, (value: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramValue = searchParams.get(key);
  const [value, setValue] = useState(() => paramValue ?? defaultValue);

  useEffect(() => {
    setValue(paramValue ?? defaultValue);
  }, [paramValue, defaultValue]);

  const setValueAndUrl = useCallback(
    (next: string) => {
      setValue(next);
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next) params.set(key, next);
          else params.delete(key);
          return params;
        },
        { replace: true }
      );
    },
    [key, setSearchParams]
  );

  return [value, setValueAndUrl];
}

/** Update several query params in one navigation (keeps unrelated params e.g. flow). */
export function usePatchSearchParams() {
  const [, setSearchParams] = useSearchParams();

  return useCallback(
    (patch: Record<string, string | null | undefined>) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v == null || v === '') params.delete(k);
            else params.set(k, v);
          }
          return params;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );
}
