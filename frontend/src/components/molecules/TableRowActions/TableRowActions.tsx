import type { ReactNode } from 'react';
import { Button } from '../../atoms/Button';
import { PermissionGuard } from '../../PermissionGuard';

export const TABLE_ICON_BTN_CLASS =
  '!p-0 !min-w-0 !min-h-0 border-0 shadow-none bg-transparent !no-underline hover:!no-underline focus:!no-underline';

export type TableIconColor = 'primary' | 'danger' | 'warning' | 'secondary';

const colorClasses: Record<TableIconColor, string> = {
  primary: 'text-primary hover:text-primary',
  danger: 'text-danger hover:text-danger',
  warning: 'text-warning hover:text-warning',
  secondary: 'text-secondary hover:text-secondary',
};

function MaybePermissionGuard({
  permission,
  children,
}: {
  permission?: string;
  children: ReactNode;
}) {
  if (!permission) return <>{children}</>;
  return <PermissionGuard permission={permission}>{children}</PermissionGuard>;
}

export interface TableIconButtonProps {
  iconClass: string;
  color?: TableIconColor;
  onClick: () => void;
  'aria-label': string;
  iconSize?: 'sm' | 'lg';
  disabled?: boolean;
}

/** Borderless icon-only table action button (no underline). */
export function TableIconButton({
  iconClass,
  color = 'primary',
  onClick,
  'aria-label': ariaLabel,
  iconSize = 'lg',
  disabled = false,
}: TableIconButtonProps) {
  const sizeClass = iconSize === 'sm' ? 'text-sm' : 'text-lg';
  return (
    <Button
      variant="link"
      className={`${TABLE_ICON_BTN_CLASS} ${colorClasses[color]}`}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      <i className={`${iconClass} ${sizeClass}`} />
    </Button>
  );
}

export interface TableRowActionsProps {
  onEdit?: () => void;
  onDelete?: () => void;
  editPermission?: string;
  deletePermission?: string;
  editColor?: TableIconColor;
  iconSize?: 'sm' | 'lg';
  children?: ReactNode;
  className?: string;
}

/** Standard edit + delete icon actions for data tables. */
export function TableRowActions({
  onEdit,
  onDelete,
  editPermission,
  deletePermission,
  editColor = 'primary',
  iconSize = 'lg',
  children,
  className = 'flex gap-2 items-center justify-center flex-nowrap',
}: TableRowActionsProps) {
  return (
    <div className={className}>
      {children}
      {onEdit ? (
        <MaybePermissionGuard permission={editPermission}>
          <TableIconButton
            iconClass="ti ti-edit"
            color={editColor}
            iconSize={iconSize}
            onClick={onEdit}
            aria-label="Edit"
          />
        </MaybePermissionGuard>
      ) : null}
      {onDelete ? (
        <MaybePermissionGuard permission={deletePermission}>
          <TableIconButton
            iconClass="ti ti-trash"
            color="danger"
            iconSize={iconSize}
            onClick={onDelete}
            aria-label="Delete"
          />
        </MaybePermissionGuard>
      ) : null}
    </div>
  );
}
