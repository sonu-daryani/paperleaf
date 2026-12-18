import { REQUISITION_STATUS } from '../services/requisitionsApi';

const STATUS_LABELS: Record<string, string> = {
  [REQUISITION_STATUS.PENDING_ACK_REQUEST_TO]: 'Pending acknowledge (req to)',
  [REQUISITION_STATUS.PENDING_ACK_RECEIVE]: 'Pending acknowledge (received)',
  [REQUISITION_STATUS.COMPLETED]: 'Completed',
};

const STATUS_LABEL_DELIVERED = 'Delivered';

const DELIVERED_GROUP: string[] = [
  REQUISITION_STATUS.IN_PROGRESS,
  REQUISITION_STATUS.DISPATCH,
  REQUISITION_STATUS.IN_TRANSIT,
  REQUISITION_STATUS.DELIVERED,
];

/** Human-readable requisition status for tables and detail views. */
export function getRequisitionStatusLabel(status: string): string {
  if (STATUS_LABELS[status]) return STATUS_LABELS[status];
  if (DELIVERED_GROUP.includes(status)) return STATUS_LABEL_DELIVERED;
  return status;
}

/**
 * Bootstrap badge classes with readable text on dark backgrounds.
 * Uses explicit `text-white` where theme overrides would otherwise force dark text.
 */
export function getRequisitionStatusBadgeClass(status: string): string {
  switch (status) {
    case REQUISITION_STATUS.COMPLETED:
      return 'badge text-bg-success text-white';
    case REQUISITION_STATUS.PENDING_ACK_RECEIVE:
      return 'badge text-bg-info text-white';
    case REQUISITION_STATUS.PENDING_ACK_REQUEST_TO:
      return 'badge text-bg-warning text-dark';
    default:
      if (DELIVERED_GROUP.includes(status)) {
        return 'badge text-bg-primary text-white';
      }
      return 'badge text-bg-secondary text-white';
  }
}
