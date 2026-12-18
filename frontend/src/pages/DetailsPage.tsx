import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import {
  getRequisitionById,
  acknowledgeReceive,
  type RequisitionResponse,
  REQUISITION_STATUS,
} from '../services/requisitionsApi';
import { authApi, type UserResponse } from '../services/authApi';
import { getUserBranchIds, getUserSubcentreIds, isHqUserProfile } from '../utils/userEntity';
import { catalogueApi, type Product } from '../services/catalogueApi';
import { Button } from '../components/atoms/Button';
import { CloseButton } from '../components/atoms/CloseButton';
import { RequisitionEditModal } from '../components/RequisitionEditModal';
import { RequisitionDetailsContent } from '../components/RequisitionDetailsContent';
import {
  getRequisitionStatusBadgeClass,
  getRequisitionStatusLabel,
} from '../utils/requisitionStatus';
import { AcknowledgeReceiveModal } from '../components/AcknowledgeReceiveModal';
import { PageHeader } from '../components/page-layout';

export const DetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [showThankYou, setShowThankYou] = useState(
    () => (location.state as { thankYou?: boolean } | null)?.thankYou === true
  );
  const [req, setReq] = useState<RequisitionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [editModalRequisitionId, setEditModalRequisitionId] = useState<number | null>(null);
  const [showAcknowledgeModal, setShowAcknowledgeModal] = useState(false);
  const [productMap, setProductMap] = useState<Record<number, Product>>({});
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<UserResponse | null>(null);
  const [userContext, setUserContext] = useState<{
    entityType?: string;
    branchId?: number;
    subcentreId?: number;
    branchIds?: number[];
    subcentreIds?: number[];
  }>({});

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const r = await getRequisitionById(id);
      setReq(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load requisition');
      setReq(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    authApi.getCurrentUser().then((u) => {
      setMe(u);
      setUserContext({
        entityType: u.entityType,
        branchId: u.branchId,
        subcentreId: u.subcentreId,
        branchIds: getUserBranchIds(u),
        subcentreIds: getUserSubcentreIds(u),
      });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!req?.items?.length) {
      setProductMap({});
      return;
    }
    const ids = [...new Set(req.items.map((it) => it.productId).filter(Boolean))] as number[];
    if (ids.length === 0) {
      setProductMap({});
      return;
    }
    Promise.allSettled(ids.map((productId) => catalogueApi.getProduct(String(productId)))).then((results) => {
      const map: Record<number, Product> = {};
      results.forEach((res, i) => {
        if (res.status === 'fulfilled' && ids[i]) map[ids[i]] = res.value;
      });
      setProductMap(map);
    });
  }, [req?.id, req?.items]);

  const isRecipient = (r: RequisitionResponse): boolean => {
    if (r.toEntityType === 'subcentre' && r.toSubcentreId != null)
      return (userContext.subcentreIds ?? []).includes(r.toSubcentreId);
    if (r.toEntityType === 'hq') return isHqUserProfile(me);
    return false;
  };
  const isRequester = (r: RequisitionResponse): boolean => {
    if (r.fromEntityType === 'branch' && r.fromBranchId != null)
      return (userContext.branchIds ?? []).includes(r.fromBranchId);
    if (r.fromEntityType === 'subcentre' && r.fromSubcentreId != null)
      return (userContext.subcentreIds ?? []).includes(r.fromSubcentreId);
    return false;
  };
  const runAction = async (fn: () => Promise<unknown>) => {
    setActionLoading(true);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !id) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error && !req) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger">{error}</div>
        <Button type="button" variant="outline-secondary" size="medium" onClick={() => navigate('/listings')}>
          Back to list
        </Button>
      </div>
    );
  }

  if (!req) {
    return (
      <div className="container py-4">
        <p className="text-muted">Requisition not found.</p>
        <Button type="button" variant="outline-secondary" size="medium" onClick={() => navigate('/listings')}>
          Back to list
        </Button>
      </div>
    );
  }

  return (
    <div className="container px-2 px-md-3">
      <PageHeader
        className="mb-3"
        title={`Invoice #${req.invoiceNum ?? req.id}`}
        actions={
          <div className="d-flex gap-2 flex-wrap">
          <Button variant="outline-secondary" size="small" onClick={() => navigate('/listings')} title="Back to requisitions list" aria-label="Back to list">
            ← Back to list
          </Button>
          <Button
            variant="primary"
            size="small"
            onClick={async () => {
              const { downloadRequisitionInvoicePdf } = await import('../utils/invoicePdf');
              downloadRequisitionInvoicePdf(req);
            }}
            title="Download invoice (PDF)"
            aria-label="Download invoice"
          >
            <i className="ti ti-download me-1" aria-hidden />
            Download invoice
          </Button>
          {req.status === REQUISITION_STATUS.PENDING_ACK_REQUEST_TO && isRecipient(req) && (
            <Button variant="outline-primary" size="small" onClick={() => setEditModalRequisitionId(req.id)} title="Edit requisition and mark delivered" aria-label="Edit & acknowledge">
              <i className="ti ti-edit me-1" aria-hidden />
              Edit
            </Button>
          )}
        </div>
        }
      />

      {showThankYou && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          <strong>Thank you!</strong> Your requisition has been created successfully.
          <CloseButton onClick={() => setShowThankYou(false)} />
        </div>
      )}

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <CloseButton onClick={() => setError(null)} />
        </div>
      )}

      <RequisitionDetailsContent
        req={req}
        productMap={productMap}
        statusElement={
          <span className={getRequisitionStatusBadgeClass(req.status)}>
            {getRequisitionStatusLabel(req.status)}
          </span>
        }
      />

      <div className="d-flex gap-2 flex-wrap mt-3 mb-3">
        {req.status === REQUISITION_STATUS.PENDING_ACK_RECEIVE && isRequester(req) && (
          <Button
            type="button"
            variant="success"
            size="small"
            onClick={() => setShowAcknowledgeModal(true)}
            title="Acknowledge receive"
            aria-label="Acknowledge receive"
          >
            <i className="ti ti-circle-check" aria-hidden />
          </Button>
        )}
      </div>

      <AcknowledgeReceiveModal
        isOpen={showAcknowledgeModal}
        onClose={() => setShowAcknowledgeModal(false)}
        req={req}
        productMap={productMap}
        onAcknowledge={() => runAction(() => acknowledgeReceive(req.id))}
        loading={actionLoading}
      />

      <RequisitionEditModal
        isOpen={editModalRequisitionId != null}
        requisitionId={editModalRequisitionId}
        onClose={() => setEditModalRequisitionId(null)}
        onSaved={load}
      />
    </div>
  );
};
