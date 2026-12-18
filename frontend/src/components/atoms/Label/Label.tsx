import { cn } from '../../../utils/cn';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = ({ 
  className, 
  children, 
  required,
  ...props 
}: LabelProps) => {
  return (
    <label
      className={cn(
        'block text-left text-sm font-medium text-plText-secondary mb-1 font-sans',
        className
      )}
      {...props}
    >
      {children}
      {required && <span className="text-red-500 ml-1">*</span>}
    </label>
  );
};
