/**
 * Reusable Bootstrap modal with configurable size, title, subtitle, body (JSX),
 * and confirm/cancel actions.
 */
import type { ReactNode } from 'react';
import { Button } from './atoms/Button';
import { CloseButton } from './atoms/CloseButton';

export type ConfirmModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const SIZE_CLASS: Record<ConfirmModalSize, string> = {
  sm: 'modal-sm',
  md: '',
  lg: 'modal-lg',
  xl: 'modal-xl',
  full: 'modal-fullscreen',
};

export type ConfirmButtonVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

export interface ConfirmModalProps {
  /** Whether the modal is visible */
  isOpen: boolean;
  /** Called when modal should close (X, backdrop, Cancel/Back) */
  onClose: () => void;
  /** Main title in the header */
  title: string;
  /** Optional subtitle below the title */
  subTitle?: string;
  /** Body content (supports JSX) – use either this or children */
  message?: ReactNode;
  /** Body content (supports JSX) – use when you need full control; overrides message if both provided */
  children?: ReactNode;
  /** Modal width */
  size?: ConfirmModalSize;
  /** Optional max width (e.g. '95vw') when size is xl */
  maxWidth?: string;
  /** Whether the modal body is scrollable */
  scrollable?: boolean;
  /** Confirm button label */
  confirmButtonText?: string;
  /** Cancel/Back button label */
  cancelButtonText?: string;
  /** Called when user clicks Confirm; can be async */
  onConfirm?: () => void | Promise<void>;
  /** Called when user clicks Cancel/Back; defaults to onClose */
  onCancel?: () => void;
  /** Show loading state on confirm button and disable cancel */
  loading?: boolean;
  /** Show cancel button (default true when onConfirm is set) */
  showCancel?: boolean;
  /** Show confirm button (default true when onConfirm is set) */
  showConfirm?: boolean;
  /** Confirm button Bootstrap variant */
  confirmButtonVariant?: ConfirmButtonVariant;
  /** Disable confirm button (e.g. when form is invalid) */
  confirmDisabled?: boolean;
  /** Title for the close (X) button */
  closeButtonTitle?: string;
  /** Aria label for close button */
  closeButtonAriaLabel?: string;
  /** Custom footer (replaces default Cancel/Confirm when provided) */
  footer?: ReactNode;
}

export function ConfirmModal({
  isOpen,
  onClose,
  title,
  subTitle,
  message,
  children,
  size = 'md',
  maxWidth,
  scrollable = true,
  confirmButtonText = 'Confirm',
  cancelButtonText = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
  showCancel = true,
  showConfirm = !!onConfirm,
  confirmButtonVariant = 'primary',
  confirmDisabled = false,
  closeButtonTitle = 'Close',
  closeButtonAriaLabel = 'Close',
  footer: customFooter,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const handleCancel = () => {
    (onCancel ?? onClose)();
  };

  const handleConfirm = async () => {
    if (!onConfirm) return;
    await onConfirm();
    onClose();
  };

  const bodyContent = children ?? message ?? null;
  const hasDefaultFooter = showCancel || (showConfirm && onConfirm);
  const hasFooter = customFooter != null || hasDefaultFooter;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="modal d-block"
      tabIndex={-1}
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className={`modal-dialog ${SIZE_CLASS[size]} ${scrollable ? 'modal-dialog-scrollable' : ''}`}
        style={maxWidth ? { width: '100%', maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-content">
          <div className="modal-header">
            <div>
              <h5 id="confirm-modal-title" className="modal-title">{title}</h5>
              {subTitle && (
                <p className="text-muted small mb-0 mt-1">{subTitle}</p>
              )}
            </div>
            <CloseButton
              onClick={onClose}
              title={closeButtonTitle}
              aria-label={closeButtonAriaLabel}
            />
          </div>
          {bodyContent != null && (
            <div className="modal-body">
              {bodyContent}
            </div>
          )}
          {hasFooter && (
            <div className="modal-footer">
              {customFooter != null ? (
                customFooter
              ) : (
                <>
                  {showCancel && (
                    <Button
                      variant="outline-secondary"
                      size="small"
                      onClick={handleCancel}
                      disabled={loading}
                    >
                      {cancelButtonText}
                    </Button>
                  )}
                  {showConfirm && onConfirm && (
                    <Button
                      variant={confirmButtonVariant as 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'}
                      size="small"
                      disabled={loading || confirmDisabled}
                      onClick={handleConfirm}
                      isLoading={loading}
                    >
                      {confirmButtonText}
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
