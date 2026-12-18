import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from '@mui/material';
import type { DialogProps } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { Button } from '../../atoms/Button';
import { cn } from '../../../utils/cn';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showCloseButton?: boolean;
  /** Block backdrop click, escape key, and header close while true */
  disableClose?: boolean;
}

const sizeMap: Record<string, DialogProps['maxWidth']> = {
  xs: 'xs',
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
};

export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  className,
  showCloseButton = true,
  disableClose = false,
}: ModalProps) => {
  const handleClose = (_event: object, reason?: string) => {
    if (disableClose) return;
    if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
      onClose();
      return;
    }
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      disableEscapeKeyDown={disableClose}
      maxWidth={sizeMap[size] || 'md'}
      fullWidth
      PaperProps={{
        className: cn('pl-modal', className),
      }}
    >
      <DialogTitle className="pl-modal__title flex items-center justify-between pr-2">
        <span>{title}</span>
        {showCloseButton && (
          <IconButton
            aria-label="close"
            onClick={() => {
              if (!disableClose) onClose();
            }}
            disabled={disableClose}
            size="small"
            className="text-gray-400 hover:text-gray-600"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </DialogTitle>
      <DialogContent className="pl-modal__body pl-scroll-hide pt-2 px-6 pb-4">{children}</DialogContent>
      {footer && <DialogActions className="px-6 py-4">{footer}</DialogActions>}
    </Dialog>
  );
};

export interface ModalFooterProps {
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  confirmColor?: 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  showCancel?: boolean;
  disabled?: boolean;
}

export const ModalFooterButtons = ({
  onCancel,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isLoading = false,
  confirmColor = 'primary',
  showCancel = true,
  disabled = false,
}: ModalFooterProps) => {
  return (
    <>
      {showCancel && (
        <Button
          variant="outline-secondary"
          size="medium"
          onClick={onCancel}
          disabled={isLoading}
        >
          {cancelLabel}
        </Button>
      )}
      <Button
        variant="contained"
        color={confirmColor === 'error' ? 'error' : confirmColor}
        size="medium"
        onClick={onConfirm}
        disabled={isLoading || disabled}
        isLoading={isLoading}
      >
        {confirmLabel}
      </Button>
    </>
  );
};
