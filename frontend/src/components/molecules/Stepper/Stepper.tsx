import { useNavigate } from 'react-router-dom';
import { cn } from '../../../utils/cn';

export interface StepperStep {
  number: number;
  label: string;
  route: string;
}

export interface StepperProps {
  currentStep: number;
  steps: StepperStep[];
  className?: string;
}

export const Stepper = ({ currentStep, steps, className }: StepperProps) => {
  const navigate = useNavigate();

  const handleStepClick = (step: StepperStep) => {
    // Allow navigation to previous steps or current step
    if (step.number <= currentStep) {
      navigate(step.route);
    }
  };

  return (
    <div className={cn('steps row', className)}>
      <div className="line"></div>
      {steps.map((step) => {
        const isActive = step.number === currentStep;
        const isClickable = step.number <= currentStep;
        
        return (
          <div
            key={step.number}
            className={cn(
              'step',
              isClickable && 'cursor-pointer',
            )}
            onClick={() => isClickable && handleStepClick(step)}
            style={{
              cursor: isClickable ? 'pointer' : 'default',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              if (isClickable) {
                e.currentTarget.style.transform = 'translateY(-2px)';
              }
            }}
            onMouseLeave={(e) => {
              if (isClickable) {
                e.currentTarget.style.transform = 'translateY(0)';
              }
            }}
            title={isClickable ? `Go to ${step.label}` : undefined}
          >
            <div className={cn('circle bg-white text-primary', isActive && 'active bg-primary text-white')}>
              {step.number}
            </div>
            <div className="label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
};
