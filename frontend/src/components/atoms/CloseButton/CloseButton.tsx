import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../../utils/cn';

export type CloseButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function CloseButton({
  type = 'button',
  className,
  'aria-label': ariaLabel = 'Close',
  ...props
}: CloseButtonProps) {
  return <button type={type} className={cn('btn-close', className)} aria-label={ariaLabel} {...props} />;
}
