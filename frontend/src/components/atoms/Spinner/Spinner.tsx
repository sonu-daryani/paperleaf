import { CircularProgress } from '@mui/material';
import type { CircularProgressProps } from '@mui/material';

export interface SpinnerProps extends Omit<CircularProgressProps, 'size' | 'color'> {
  size?: 'small' | 'medium' | 'large' | number;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

const sizeMap: Record<string, number> = {
  small: 24,
  medium: 40,
  large: 56,
};

export const Spinner = ({
  size = 'medium',
  color = 'primary',
  ...props
}: SpinnerProps) => {
  const sizeValue = typeof size === 'string' ? sizeMap[size] || 40 : size;

  return (
    <CircularProgress
      size={sizeValue}
      color={color}
      {...props}
    />
  );
};
