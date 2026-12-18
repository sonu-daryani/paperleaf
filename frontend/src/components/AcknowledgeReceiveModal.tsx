/**
 * Preview modal shown before acknowledging receipt. Uses RequisitionDetailsContent
 * and the reusable Modal for consistent size, title, and Back/Acknowledge actions.
 */
import type { RequisitionResponse } from '../services/requisitionsApi';
import type { Product } from '../services/catalogueApi';
import { RequisitionDetailsContent } from './RequisitionDetailsContent';
import { Modal, ModalFooterButtons } from './molecules/Modal';

export interface AcknowledgeReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  req: RequisitionResponse | null;
  productMap: Record<number, Product>;
  onAcknowledge: () => Promise<void>;
  loading?: boolean;
}

export function AcknowledgeReceiveModal({
  isOpen,
  onClose,
  req,
  productMap,
  onAcknowledge,
  loading = false,
}: AcknowledgeReceiveModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Acknowledge receipt"
      size="xl"
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={onAcknowledge}
          confirmLabel="Acknowledge"
          cancelLabel="Back"
          isLoading={loading}
          disabled={!req}
          confirmColor="success"
        />
      }
    >
      {req ? (
        <RequisitionDetailsContent req={req} productMap={productMap} />
      ) : (
        <p className="text-muted mb-0">Loading…</p>
      )}
    </Modal>
  );
}
