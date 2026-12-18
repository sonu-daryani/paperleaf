import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import type { RootState } from '../app/store';
import { Stepper } from '../components/molecules/Stepper';
import { TableScrollWrapper } from '../components/molecules/DataTable';
import { createRequisition } from '../services/requisitionsApi';
import { clearCart } from '../features/cart/cartSlice';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../components/FallbackImage';
import { Button } from '../components/atoms/Button';

export interface SummaryLocationState {
  formData: {
    countryId: string;
    stateId: string;
    zoneId: string;
    subcentreId: string;
    remarks: string;
    adjustment: number;
    onBehalfOf: '' | 'branch' | 'subcentre' | 'vendor';
    hqBranchId: string;
    hqSubcentreId: string;
    hqVendorId: string;
    reqTo: 'subcentre' | 'hq';
  };
  entityType: string;
  canManageRequisition: boolean;
  locationContext?: {
    countryName?: string | null;
    stateName?: string | null;
    zoneName?: string | null;
    subcentreName?: string | null;
    branchName?: string | null;
  } | null;
}

export const SummaryPage = () => {
  const { items } = useSelector((state: RootState) => state.cart);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const state = location.state as SummaryLocationState | null;

  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submittedSuccessRef = useRef(false);

  const formData = state?.formData;
  const entityType = state?.entityType ?? '';
  const canManageRequisition = state?.canManageRequisition ?? false;
  const locationContext = state?.locationContext;

  useEffect(() => {
    if (submittedSuccessRef.current) return;
    if (!formData || items.length === 0) {
      navigate('/create-requisition', { replace: true });
    }
  }, [formData, items.length, navigate]);

  const itemsTotal = items.reduce(
    (total, item) => total + (item.product.inr || 0) * item.quantity,
    0
  );
  const adjustment = formData?.adjustment ?? 0;
  const netTotal = itemsTotal + adjustment;

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!formData || items.length === 0) return;
    setSubmitError(null);
    setSubmitLoading(true);
    try {
      const payload: Parameters<typeof createRequisition>[0] = {
        remarks: formData.remarks || undefined,
        adjustment: formData.adjustment,
        items: items.map((item) => ({
          productId: Number(item.product.integerId),
          quantity: item.quantity,
          unitPrice: item.product.inr ?? undefined,
        })),
      };
      if (entityType === 'branch') {
        payload.reqTo = formData.reqTo ?? 'subcentre';
      }
      if (entityType === 'subcentre') {
        payload.reqTo = 'hq';
      }
      if (entityType === 'hq' && canManageRequisition) {
        payload.onBehalfOf = formData.onBehalfOf;
        if (formData.onBehalfOf === 'branch') {
          payload.branchId = parseInt(formData.hqBranchId, 10);
          payload.reqTo = formData.reqTo ?? 'subcentre';
        }
        if (formData.onBehalfOf === 'subcentre') payload.subcentreId = parseInt(formData.hqSubcentreId, 10);
        if (formData.onBehalfOf === 'vendor' && formData.hqVendorId) payload.vendorId = parseInt(formData.hqVendorId, 10);
      }
      const created = await createRequisition(payload);
      submittedSuccessRef.current = true;
      navigate(`/details/${created.id}`, { state: { thankYou: true } });
      dispatch(clearCart());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create requisition');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (!formData || items.length === 0) {
    return null;
  }

  return (
    <div>
      <section className="ftco-section pb-3">
        <div className="container px-2 px-md-3">
          <Stepper
            currentStep={3}
            steps={[
              { number: 1, label: 'My Cart', route: '/cart' },
              { number: 2, label: 'Create Requisition', route: '/create-requisition' },
              { number: 3, label: 'Review & Confirm', route: '/summary' },
              { number: 4, label: 'Thank You', route: '/listings' },
            ]}
          />

          {submitError && (
            <div className="alert alert-danger mb-3" role="alert">
              {submitError}
            </div>
          )}

          <div className="row ftco-animate">
            <div className="col-md-12 deliverybox p-1 align-items-center mb-md-2">
              <div className="card">
                <div className="card-body">
                  <div className="row g-3">
                    {entityType === 'branch' && (
                      <>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>From</p>
                          <p className="fw-semibold mb-0">{locationContext?.branchName ?? 'Your Branch'}</p>
                          <p className="text-muted small mb-0">Branch</p>
                        </div>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>To</p>
                          <p className="fw-semibold mb-0">{locationContext?.subcentreName ?? 'Parent Subcentre'}</p>
                          <p className="text-muted small mb-0">Subcentre</p>
                        </div>
                      </>
                    )}
                    {entityType === 'subcentre' && (
                      <>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>From</p>
                          <p className="fw-semibold mb-0">{locationContext?.subcentreName ?? 'Your Subcentre'}</p>
                          <p className="text-muted small mb-0">Subcentre</p>
                        </div>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>To</p>
                          <p className="fw-semibold mb-0">HQ</p>
                          <p className="text-muted small mb-0">Headquarters</p>
                        </div>
                      </>
                    )}
                    {entityType === 'hq' && (
                      <>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>From</p>
                          <p className="fw-semibold mb-0">
                            {formData.onBehalfOf === 'branch'
                              ? 'Selected Branch'
                              : formData.onBehalfOf === 'subcentre'
                                ? 'Selected Subcentre'
                                : formData.onBehalfOf === 'vendor'
                                  ? 'Selected Vendor'
                                  : '—'}
                          </p>
                        </div>
                        <div className="col-12 col-md-5">
                          <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>To</p>
                          <p className="fw-semibold mb-0">
                            {formData.reqTo === 'subcentre' && formData.onBehalfOf === 'branch'
                              ? 'Parent Subcentre'
                              : 'HQ'}
                          </p>
                        </div>
                      </>
                    )}
                    <div className="col-12 col-md-2 d-flex align-items-center justify-content-md-end">
                      <span className="text-muted small">
                        Invoice # and date are auto-generated on submit.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-12">
              <div className="row ftco-animate">
                <div className="col-md-12 mb-2 heading-section">
                  <h6 className="text-sm md:text-base lg:text-lg">Item Summary</h6>
                  <div className="card col-md-12 mx-auto">
                    <div className="card-body px-2 py-1">
                      <TableScrollWrapper>
                        <table className="table table-bottom-border align-middle m-0 min-w-[500px] w-full">
                          <thead>
                            <tr>
                              <th className="text-sm md:text-base lg:text-base">Image</th>
                              <th className="text-sm md:text-base lg:text-base">Item</th>
                              <th className="text-sm md:text-base lg:text-base">Qty.</th>
                              <th className="text-end text-sm md:text-base lg:text-base">Price</th>
                              <th className="text-end text-sm md:text-base lg:text-base">Amount</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((item) => {
                              const amount = (item.product.inr || 0) * item.quantity;
                              return (
                                <tr key={item.product.id} className="align-middle">
                                  <td>
                                    <FallbackImage
                                      src={item.product.imageUrl || DEFAULT_PRODUCT_IMAGE}
                                      className="img-fluid border"
                                      width="50"
                                      alt={item.product.name}
                                    />
                                  </td>
                                  <td className="text-sm md:text-base lg:text-base">{item.product.name}</td>
                                  <td className="text-sm md:text-base lg:text-base">{item.quantity}</td>
                                  <td className="text-end text-sm md:text-base lg:text-base">
                                    {item.product.inr?.toFixed(2) || '0.00'}
                                  </td>
                                  <td className="text-end text-sm md:text-base lg:text-base">
                                    {amount.toFixed(2)}
                                  </td>
                                </tr>
                              );
                            })}
                            <tr>
                              <td colSpan={4} className="text-end">
                                <span className="text-sm md:text-base lg:text-base">Items Total (INR):</span>
                              </td>
                              <td className="text-end">
                                <strong className="text-sm md:text-base lg:text-base">
                                  {itemsTotal.toFixed(2)}
                                </strong>
                              </td>
                            </tr>
                            <tr>
                              <td colSpan={4} className="text-end">
                                <span className="text-sm md:text-base lg:text-base">Adjustment (INR):</span>
                              </td>
                              <td className="text-end">
                                <span className="text-sm md:text-base lg:text-base">
                                  {adjustment.toFixed(2)}
                                </span>
                              </td>
                            </tr>
                            <tr>
                              <td colSpan={4} className="text-end">
                                <span className="text-sm md:text-base lg:text-base">Net Total (INR):</span>
                              </td>
                              <td className="text-end">
                                <strong className="text-sm md:text-base lg:text-base">
                                  {netTotal.toFixed(2)}
                                </strong>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </TableScrollWrapper>
                    </div>
                  </div>
                </div>

                <div className="col-md-12">
                  <div className="card">
                    <div className="card-body">
                      <label className="form-label text-sm md:text-base lg:text-base">
                        Additional Note / Remarks:
                      </label>
                      <p className="text-sm md:text-base lg:text-base mb-0">
                        {formData.remarks || '—'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6 mb-2 mb-md-0">
                  <Button
                    type="button"
                    variant="light-primary"
                    size="medium"
                    className="w-100 w-md-auto"
                    onClick={() => navigate('/create-requisition')}
                    disabled={submitLoading}
                  >
                    &larr; Back
                  </Button>
                </div>
                <div className="col-12 col-md-6 text-start text-md-end">
                  <Button
                    type="button"
                    variant="contained"
                    color="primary"
                    size="medium"
                    className="w-100 w-md-auto"
                    onClick={handleSubmit}
                    disabled={submitLoading}
                    isLoading={submitLoading}
                  >
                    {submitLoading ? 'Submitting…' : 'Submit'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
