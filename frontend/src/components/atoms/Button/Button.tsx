import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../../utils/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'outlined'
  | 'contained'
  | 'light-primary'
  | 'outline-primary'
  | 'outline-secondary'
  | 'outline-danger'
  | 'link'
  | 'table-link';

export type ButtonSize = 'small' | 'medium' | 'large';

export interface CustomButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  variant?: ButtonVariant;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  size?: ButtonSize;
  onPress?: () => void;
  isLoading?: boolean;
  /** When loading, show only the spinner (good for icon-only buttons). */
  spinnerOnly?: boolean;
  isDisabled?: boolean;
}

const SIZE_CLASS: Record<ButtonSize, string> = {
  small: 'btn-sm',
  medium: '',
  large: 'btn-lg',
};

function getVariantClass(variant: ButtonVariant, color: CustomButtonProps['color']): string {
  // Explicit outline variants
  if (variant === 'outline-primary') return 'btn-outline-primary';
  if (variant === 'outline-secondary') return 'btn-outline-secondary';
  if (variant === 'outline-danger') return 'btn-outline-danger';
  if (variant === 'outlined') {
    if (color === 'primary') return 'btn-outline-primary';
    if (color === 'success') return 'btn-outline-success';
    if (color === 'error') return 'btn-outline-danger';
    if (color === 'warning') return 'btn-outline-warning';
    if (color === 'info') return 'btn-outline-info';
    if (color === 'secondary') return 'btn-outline-secondary';
    return 'btn-outline-secondary';
  }
  // Contained / solid
  if (variant === 'contained') {
    if (color === 'success') return 'btn-success';
    if (color === 'error') return 'btn-danger';
    if (color === 'warning') return 'btn-warning';
    if (color === 'info') return 'btn-info';
    if (color === 'secondary') return 'btn-secondary';
    return 'btn-primary';
  }
  // Named variants
  if (variant === 'link') return 'btn-link';
  if (variant === 'table-link') return 'btn-link link-primary p-0 text-start text-decoration-none';
  if (variant === 'light-primary') return 'btn-light-primary';
  if (variant === 'primary') return 'btn-primary';
  if (variant === 'secondary') return 'btn-secondary';
  if (variant === 'success') return 'btn-success';
  if (variant === 'danger') return 'btn-danger';
  if (variant === 'warning') return 'btn-warning';
  if (variant === 'info') return 'btn-info';
  return 'btn-primary';
}

export const Button = ({
  className,
  variant = 'primary',
  color = 'primary',
  size = 'small',
  onPress,
  onClick,
  isLoading,
  spinnerOnly,
  isDisabled,
  disabled,
  type = 'button',
  children,
  ...props
}: CustomButtonProps) => {
  const handleClick = onClick ?? onPress;
  const isButtonDisabled = disabled ?? isDisabled ?? isLoading;

  const isTableLink = variant === 'table-link';
  const isLinkVariant = variant === 'link' || isTableLink;

  return (
    <button
      type={type}
      className={cn(
        'btn',
        !isLinkVariant && 'pl-btn',
        getVariantClass(variant, color),
        !isTableLink && SIZE_CLASS[size],
        !isTableLink && 'd-inline-flex align-items-center gap-1',
        className
      )}
      onClick={handleClick}
      disabled={isButtonDisabled}
      {...props}
    >
      {isLoading ? (
        spinnerOnly ? (
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
        ) : (
          <>
            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
            {children}
          </>
        )
      ) : (
        children
      )}
    </button>
  );
};
