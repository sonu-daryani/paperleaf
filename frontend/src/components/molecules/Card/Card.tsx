import { Card as MUICard, CardContent, CardHeader } from '@mui/material';
import type { CardProps as MUICardProps } from '@mui/material';
import { muiCard, muiCardHeader, muiCardTitle } from '../../../lib/uiClasses';
import { cn } from '../../../utils/cn';

export interface CustomCardProps extends Omit<MUICardProps, 'title'> {
  title?: string;
  headerClassName?: string;
  bodyClassName?: string;
}

export const Card = ({
  children,
  title,
  className,
  headerClassName,
  bodyClassName,
  ...props
}: CustomCardProps) => {
  return (
    <MUICard className={cn(muiCard, className)} elevation={0} {...props}>
      {title && (
        <CardHeader
          className={cn(muiCardHeader, headerClassName)}
          title={<h3 className={muiCardTitle}>{title}</h3>}
        />
      )}
      <CardContent className={bodyClassName}>{children}</CardContent>
    </MUICard>
  );
};
