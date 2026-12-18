import { IconButton as MUIIconButton, Tooltip } from '@mui/material';
import type { IconButtonProps as MUIIconButtonProps } from '@mui/material';
import { cn } from '../../../utils/cn';

export interface IconButtonProps extends Omit<MUIIconButtonProps, 'size'> {
  icon: React.ReactNode;
  label?: string;
  tooltip?: string;
  size?: 'small' | 'medium' | 'large';
}

export const IconButton = ({
  icon,
  label,
  tooltip,
  size = 'medium',
  className,
  ...props
}: IconButtonProps) => {
  const button = (
    <MUIIconButton
      size={size}
      className={cn('font-sans', className)}
      aria-label={tooltip || label}
      {...props}
    >
      {icon}
      {label && <span className="ml-1">{label}</span>}
    </MUIIconButton>
  );

  if (tooltip) {
    return <Tooltip title={tooltip}>{button}</Tooltip>;
  }

  return button;
};
