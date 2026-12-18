import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import { cn } from '../../../utils/cn';
import { Spinner } from '../Spinner';

export interface BackdropLoaderProps {
  /** When false, nothing is rendered. */
  open: boolean;
  message?: string;
  /** Cover the viewport (portaled to document.body). */
  fullScreen?: boolean;
  className?: string;
  /** Used for contained overlays on empty sections (e.g. initial page load). */
  minHeight?: CSSProperties['minHeight'];
}

export const BackdropLoader = ({
  open,
  message = 'Loading…',
  fullScreen = false,
  className,
  minHeight,
}: BackdropLoaderProps) => {
  if (!open) return null;

  const overlay = (
    <div
      className={cn(
        'pl-backdrop-loader',
        fullScreen && 'pl-backdrop-loader--fullscreen',
        className
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={message}
      style={minHeight != null ? { minHeight } : undefined}
    >
      <Spinner size="large" color="primary" />
      {message ? <p className="pl-backdrop-loader__message">{message}</p> : null}
    </div>
  );

  if (fullScreen) {
    return createPortal(overlay, document.body);
  }

  return overlay;
};
