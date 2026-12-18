import { Alert as MUIAlert } from '@mui/material';
import type { AlertProps as MUIAlertProps } from '@mui/material';
import { cn } from '../../../utils/cn';

export interface CustomAlertProps extends Omit<MUIAlertProps, 'severity'> {
  title?: string;
  message: string;
  severity?: 'error' | 'warning' | 'info' | 'success';
}

export const Alert = ({
  title,
  message,
  severity = 'error',
  className,
  ...props
}: CustomAlertProps) => {
  return (
    <MUIAlert
      severity={severity}
      className={cn('font-sans rounded-lg', className)}
      {...props}
    >
      {title && <div className="font-semibold mb-1">{title}</div>}
      <div>{message}</div>
    </MUIAlert>
  );
};
