import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Tooltip } from '@mui/material';
import type { TooltipProps } from '@mui/material';
import { useDebouncedCallback } from '../../../hooks/useDebouncedCallback';
import { cn } from '../../../utils/cn';

const MEASURE_DEBOUNCE_MS = 100;

export interface TruncatedTooltipLabelProps {
  text: string;
  className?: string;
  placement?: TooltipProps['placement'];
}

/** Shows a tooltip with full text only when the label is ellipsized (not fully visible). */
export function TruncatedTooltipLabel({
  text,
  className,
  placement = 'right',
}: TruncatedTooltipLabelProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setTruncated(el.scrollWidth > el.clientWidth + 1);
  }, []);

  const debouncedMeasure = useDebouncedCallback(measure, MEASURE_DEBOUNCE_MS);

  useLayoutEffect(() => {
    measure();
  }, [text, measure]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => debouncedMeasure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [debouncedMeasure]);

  return (
    <Tooltip
      title={text}
      placement={placement}
      arrow
      enterDelay={400}
      disableHoverListener={!truncated}
      disableFocusListener={!truncated}
      disableTouchListener={!truncated}
      slotProps={{
        tooltip: {
          sx: { maxWidth: 320, fontSize: '0.8125rem' },
        },
      }}
    >
      <span ref={ref} className={cn(className)}>
        {text}
      </span>
    </Tooltip>
  );
}
