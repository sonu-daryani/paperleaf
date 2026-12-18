import { Chip as MUIChip } from '@mui/material';
import type { ChipProps as MUIChipProps } from '@mui/material';
import { cn } from '../../../utils/cn';

export interface CustomChipProps extends Omit<MUIChipProps, 'variant'> {
  variant?: 'filled' | 'outlined';
  color?: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

export const Chip = ({
  className,
  variant = 'filled',
  color = 'default',
  ...props
}: CustomChipProps) => {
  return (
    <MUIChip
      variant={variant}
      color={color}
      className={cn('font-sans', className)}
      sx={{
        borderRadius: '6px',
        fontWeight: 500,
      }}
      {...props}
    />
  );
};
