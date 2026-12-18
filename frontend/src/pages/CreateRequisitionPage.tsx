import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { RootState } from '../app/store';
import { getAllVendors, type Vendor } from '../services/vendorsApi';
import { authApi } from '../services/authApi';
import { Autocomplete } from '../components/molecules/Autocomplete';
import { FieldController } from '../components/molecules/FieldController';
import { Stepper } from '../components/molecules/Stepper';
import { TableScrollWrapper } from '../components/molecules/DataTable';
import { Button } from '../components/atoms/Button';
import { FallbackImage, DEFAULT_PRODUCT_IMAGE } from '../components/FallbackImage';
import { toAutocompleteInfiniteScrollProps } from '../hooks/useInfiniteScroll';
import {
  useDirectoryBranchesInfiniteScroll,
  useDirectorySubcentresInfiniteScroll,
  useDirectoryZonesInfiniteScroll,
  useLocationStatesInfiniteScroll,
  mapBranchesToAutocompleteOptions,
  mapSubcentresToAutocompleteOptions,
} from '../hooks/useDirectoryInfiniteScroll';
import { usePermission } from '../hooks/usePermissions';
import { REQUISITION_PERMISSIONS } from '../utils/permissions';

export const CreateRequisitionPage = () => {
  const { items } = useSelector((state: RootState) => state.cart);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const createFlow = searchParams.get('flow') ?? '';
  const canManageRequisition = usePermission(REQUISITION_PERMISSIONS.MANAGE);

  const [entityType, setEntityType] = useState<string>('');
  const [locationContext, setLocationContext] = useState<{
    countryId?: number | null;
    countryName?: string | null;
    stateId?: number | null;
    stateName?: string | null;
    zoneId?: number | null;
    zoneName?: string | null;
    subcentreId?: number | null;
    subcentreName?: string | null;
    branchId?: number | null;
    branchName?: string | null;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hqBranchSearch, setHqBranchSearch] = useState('');
  const [hqSubcentreSearch, setHqSubcentreSearch] = useState('');

  const [formData, setFormData] = useState({
    countryId: '',
    stateId: '',
    zoneId: '',
    subcentreId: '',
    remarks: '',
    adjustment: 0,
    onBehalfOf: '' as '' | 'branch' | 'subcentre' | 'vendor',
    hqBranchId: '',
    hqSubcentreId: '',
    hqVendorId: '',
    /** Branch: subcentre | hq. Subcentre: always hq. HQ (on behalf of branch): subcentre | hq */
    reqTo: 'subcentre' as 'subcentre' | 'hq',
  });

  useEffect(() => {
    authApi.getCurrentUser().then((user) => {
      setEntityType(user.entityType || 'hq');
      const ctx = user.locationContext;
      if (ctx) {
        setLocationContext({
          countryId: ctx.countryId ?? null,
          countryName: ctx.countryName ?? null,
          stateId: ctx.stateId ?? null,
          stateName: ctx.stateName ?? null,
          zoneId: ctx.zoneId ?? null,
          zoneName: ctx.zoneName ?? null,
          subcentreId: ctx.subcentreId ?? null,
          subcentreName: ctx.subcentreName ?? null,
          branchId: ctx.branchId ?? null,
          branchName: ctx.branchName ?? null,
        });
        setFormData((prev) => ({
          ...prev,
          countryId: ctx.countryId != null ? String(ctx.countryId) : prev.countryId,
          stateId: ctx.stateId != null ? String(ctx.stateId) : prev.stateId,
          zoneId: ctx.zoneId != null ? String(ctx.zoneId) : prev.zoneId,
          subcentreId: ctx.subcentreId != null ? String(ctx.subcentreId) : prev.subcentreId,
          reqTo: user.entityType === 'subcentre' ? 'hq' : user.entityType === 'branch' ? 'subcentre' : prev.reqTo,
        }));
      } else {
        setLocationContext(null);
      }
    }).catch(() => {
      setEntityType('hq');
      setLocationContext(null);
    });
  }, []);

  useEffect(() => {
    if (createFlow === 'hq_vendor') {
      setFormData((prev) => ({
        ...prev,
        onBehalfOf: 'vendor',
        hqBranchId: '',
        hqSubcentreId: '',
        reqTo: 'hq',
      }));
    }
  }, [createFlow]);

  const statesScroll = useLocationStatesInfiniteScroll({
    countryId: formData.countryId,
    enabled: !!formData.countryId,
    dependencies: [formData.countryId],
  });

  const zonesScroll = useDirectoryZonesInfiniteScroll({
    stateId: formData.stateId,
    enabled: !!formData.stateId,
    dependencies: [formData.stateId],
  });

  const subcentresScroll = useDirectorySubcentresInfiniteScroll({
    zoneId: formData.zoneId,
    enabled: !!formData.zoneId,
    dependencies: [formData.zoneId],
  });

  const allBranchesScroll = useDirectoryBranchesInfiniteScroll({
    search: hqBranchSearch,
    enabled: entityType === 'hq' && formData.onBehalfOf === 'branch',
    dependencies: [hqBranchSearch],
  });

  const allSubcentresScroll = useDirectorySubcentresInfiniteScroll({
    search: hqSubcentreSearch,
    enabled: entityType === 'hq' && formData.onBehalfOf === 'subcentre',
    dependencies: [hqSubcentreSearch],
  });

  const hqBranchInfiniteScroll = toAutocompleteInfiniteScrollProps(allBranchesScroll);
  const hqSubcentreInfiniteScroll = toAutocompleteInfiniteScrollProps(allSubcentresScroll);

  // HQ: vendors for "Create from 3rd party vendor"
  const [vendorList, setVendorList] = useState<Vendor[]>([]);
  useEffect(() => {
    if (entityType === 'hq') {
      getAllVendors().then(setVendorList).catch(() => setVendorList([]));
    }
  }, [entityType]);

  // Reset dependent dropdowns when parent changes
  useEffect(() => {
    if (!formData.countryId) {
      statesScroll.reset();
    }
  }, [formData.countryId]);

  useEffect(() => {
    if (!formData.stateId) {
      zonesScroll.reset();
    }
  }, [formData.stateId]);

  useEffect(() => {
    if (!formData.zoneId) {
      subcentresScroll.reset();
    }
  }, [formData.zoneId]);

  const hqBranchOptions = useMemo(
    () => mapBranchesToAutocompleteOptions(allBranchesScroll.data),
    [allBranchesScroll.data]
  );
  const hqSubcentreOptions = useMemo(
    () => mapSubcentresToAutocompleteOptions(allSubcentresScroll.data),
    [allSubcentresScroll.data]
  );

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (items.length === 0) {
      setSubmitError('Add at least one item from the cart.');
      return;
    }
    if (entityType === 'branch' && formData.reqTo === 'subcentre') {
      if (!formData.subcentreId) {
        setSubmitError('Select a subcentre when requisition is to Subcentre.');
        return;
      }
    }
    if (entityType === 'hq' && canManageRequisition) {
      if (!formData.onBehalfOf) {
        setSubmitError('Select "Create on behalf of" (Branch, Subcentre, or Vendor).');
        return;
      }
      if (formData.onBehalfOf === 'branch' && !formData.hqBranchId) {
        setSubmitError('Select a branch when creating on behalf of Branch.');
        return;
      }
      if (formData.onBehalfOf === 'subcentre' && !formData.hqSubcentreId) {
        setSubmitError('Select a subcentre when creating on behalf of Subcentre.');
        return;
      }
      if (formData.onBehalfOf === 'vendor' && !formData.hqVendorId) {
        setSubmitError('Select a vendor when creating requisition from 3rd party vendor.');
        return;
      }
    }
    navigate('/summary', {
      state: {
        formData,
        entityType,
        canManageRequisition,
        locationContext,
      },
    });
  };

  const itemsTotal = items.reduce(
    (total, item) => total + (item.product.inr || 0) * item.quantity,
    0
  );
  const netTotal = itemsTotal + formData.adjustment;

  return (
    <div className="min-h-0">
      <section className="ftco-section pb-3">
        <div className="container px-2 px-md-3 mx-auto max-w-7xl">
          <Stepper
            currentStep={2}
            steps={[
              { number: 1, label: 'My Cart', route: '/cart' },
              { number: 2, label: 'Create Requisition', route: '/create-requisition' },
              { number: 3, label: 'Review & Confirm', route: '/summary' },
              { number: 4, label: 'Thank You', route: '/listings' },
            ]}
          />

          <form onSubmit={handleProceedToReview}>
            {entityType === 'hq' && canManageRequisition && (
              <div className="col-12 mb-3 mb-md-4">
                <h6 className="text-sm md:text-base lg:text-lg font-medium mb-2">Create on behalf of</h6>
                <div className="card">
                  <div className="card-body">
                    <div className="row g-3">
                      <div className="col-12 col-md-5 col-lg-4">
                        <label className="form-label d-block mb-2">Requester type</label>
                        <div className="d-flex flex-wrap gap-3 align-items-center">
                          <label className="form-check mb-0 flex-shrink-0">
                            <input
                              type="radio"
                              name="onBehalfOf"
                              className="form-check-input"
                              checked={formData.onBehalfOf === 'branch'}
                              onChange={() => setFormData((p) => ({ ...p, onBehalfOf: 'branch', hqSubcentreId: '', hqVendorId: '', reqTo: 'subcentre' }))}
                            />
                            <span className="form-check-label">Branch</span>
                          </label>
                          <label className="form-check mb-0 flex-shrink-0">
                            <input
                              type="radio"
                              name="onBehalfOf"
                              className="form-check-input"
                              checked={formData.onBehalfOf === 'subcentre'}
                              onChange={() => setFormData((p) => ({ ...p, onBehalfOf: 'subcentre', hqBranchId: '', hqVendorId: '', reqTo: 'hq' }))}
                            />
                            <span className="form-check-label">Subcentre</span>
                          </label>
                          <label className="form-check mb-0 flex-shrink-0">
                            <input
                              type="radio"
                              name="onBehalfOf"
                              className="form-check-input"
                              checked={formData.onBehalfOf === 'vendor'}
                              onChange={() => setFormData((p) => ({ ...p, onBehalfOf: 'vendor', hqBranchId: '', hqSubcentreId: '', reqTo: 'hq' }))}
                            />
                            <span className="form-check-label">Vendor (3rd party)</span>
                          </label>
                        </div>
                      </div>
                      {formData.onBehalfOf === 'branch' && (
                        <>
                          <div className="col-12 col-md-5 col-lg-4">
                            <Autocomplete
                              label="Branch"
                              value={formData.hqBranchId ? parseInt(formData.hqBranchId, 10) : null}
                              onChange={(v) => setFormData((p) => ({ ...p, hqBranchId: v != null ? String(v) : '' }))}
                              options={hqBranchOptions}
                              placeholder="Select Branch"
                              containerClassName="mb-0"
                              loading={allBranchesScroll.loading}
                              inputValue={hqBranchSearch}
                              onInputChange={setHqBranchSearch}
                              infiniteScroll={hqBranchInfiniteScroll}
                            />
                          </div>
                          <div className="col-12 col-md-5 col-lg-4">
                            <label className="form-label d-block mb-2">Requisition to</label>
                            <div className="d-flex flex-wrap gap-3 align-items-center">
                              <label className="form-check mb-0 flex-shrink-0">
                                <input
                                  type="radio"
                                  name="hqReqTo"
                                  className="form-check-input"
                                  checked={formData.reqTo === 'subcentre'}
                                  onChange={() => setFormData((p) => ({ ...p, reqTo: 'subcentre' }))}
                                />
                                <span className="form-check-label">Subcentre</span>
                              </label>
                              <label className="form-check mb-0 flex-shrink-0">
                                <input
                                  type="radio"
                                  name="hqReqTo"
                                  className="form-check-input"
                                  checked={formData.reqTo === 'hq'}
                                  onChange={() => setFormData((p) => ({ ...p, reqTo: 'hq' }))}
                                />
                                <span className="form-check-label">HQ</span>
                              </label>
                            </div>
                          </div>
                        </>
                      )}
                      {formData.onBehalfOf === 'subcentre' && (
                        <div className="col-12 col-md-5 col-lg-4">
                          <Autocomplete
                            label="Subcentre"
                            value={formData.hqSubcentreId ? parseInt(formData.hqSubcentreId, 10) : null}
                            onChange={(v) => setFormData((p) => ({ ...p, hqSubcentreId: v != null ? String(v) : '' }))}
                            options={hqSubcentreOptions}
                            placeholder="Select Subcentre"
                            containerClassName="mb-0"
                            loading={allSubcentresScroll.loading}
                            inputValue={hqSubcentreSearch}
                            onInputChange={setHqSubcentreSearch}
                            infiniteScroll={hqSubcentreInfiniteScroll}
                          />
                        </div>
                      )}
                      {formData.onBehalfOf === 'vendor' && (
                        <div className="col-12 col-md-5 col-lg-4">
                          <label className="form-label d-block mb-2">Vendor</label>
                          <select
                            className="form-select"
                            value={formData.hqVendorId}
                            onChange={(e) => setFormData((p) => ({ ...p, hqVendorId: e.target.value }))}
                          >
                            <option value="">Select vendor</option>
                            {vendorList.map((v) => (
                              <option key={v.id} value={String(v.id)}>
                                {v.name}{v.code ? ` (${v.code})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                    {(entityType === 'hq' && formData.onBehalfOf === 'subcentre') && (
                      <p className="text-muted small mb-0 mt-2">From selected subcentre → To: HQ</p>
                    )}
                    {(entityType === 'hq' && formData.onBehalfOf === 'branch' && formData.reqTo === 'hq' && formData.hqBranchId) && (
                      <p className="text-muted small mb-0 mt-2">From selected branch → To: HQ</p>
                    )}
                    {(entityType === 'hq' && formData.onBehalfOf === 'vendor') && (
                      <p className="text-muted small mb-0 mt-2">From selected vendor (3rd party) → To: HQ</p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {entityType === 'branch' && (
              <div className="col-12 mb-3 mb-md-4">
                <div className="card">
                  <div className="card-body">
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>From</p>
                        <p className="fw-semibold mb-0">{locationContext?.branchName ?? 'Your Branch'}</p>
                        <p className="text-muted small mb-0">Branch</p>
                      </div>
                      <div className="col-12 col-md-6">
                        <p className="text-muted small mb-1 text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>To</p>
                        <p className="fw-semibold mb-0">{locationContext?.subcentreName ?? 'Parent Subcentre'}</p>
                        <p className="text-muted small mb-0">Subcentre</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {entityType === 'subcentre' && (
              <div className="col-12 mb-3 mb-md-4">
                <div className="card">
                  <div className="card-body">
                    <p className="mb-0">From: <strong>{locationContext?.subcentreName ?? 'Subcentre'}</strong> → To: <strong>HQ</strong></p>
                  </div>
                </div>
              </div>
            )}
            <div className="row">

              <div className="col-12">
                <div className="row">
                  <div className="col-12 mb-2">
                    <h6 className="text-sm md:text-base lg:text-lg font-medium mb-0">Item Summary</h6>
                  </div>
                  <div className="col-12">
                    <div className="card w-100 overflow-hidden">
                      <div className="card-body p-2 p-md-3">
                        <TableScrollWrapper modal className="overflow-x-auto">
                          <table className="table table-bottom-border align-middle m-0 w-full min-w-[560px]">
                            <thead>
                              <tr>
                                <th className="text-sm md:text-base lg:text-base"></th>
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
                                      <input type="checkbox" />
                                    </td>
                                    <td>
                                      <FallbackImage
                                        src={
                                          item.product.imageUrl ||
                                          DEFAULT_PRODUCT_IMAGE
                                        }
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
                                    <td className="text-end text-sm md:text-base lg:text-base">{amount.toFixed(2)}</td>
                                  </tr>
                                );
                              })}
                              <tr>
                                <td colSpan={5} className="text-end">
                                  <span className="text-sm md:text-base lg:text-base">Items Total (INR):</span>
                                </td>
                                <td className="text-end">
                                  <strong className="text-sm md:text-base lg:text-base">{itemsTotal.toFixed(2)}</strong>
                                </td>
                              </tr>
                              <tr>
                                <td colSpan={5} className="text-end align-middle">
                                  <span className="text-sm md:text-base">Adjustment (INR):</span>
                                </td>
                                <td className="text-end align-middle">
                                  <input
                                    type="number"
                                    value={formData.adjustment}
                                    className="form-control d-inline-block min-w-[5rem] w-24 py-2 px-2 text-sm text-end"
                                    onChange={(e) =>
                                      setFormData((prev) => ({
                                        ...prev,
                                        adjustment: parseFloat((e.target as HTMLInputElement).value) || 0,
                                      }))
                                    }
                                    aria-label="Adjustment amount"
                                  />
                                </td>
                              </tr>
                              <tr>
                                <td colSpan={5} className="text-end">
                                  Net Total (INR):
                                </td>
                                <td className="text-end">
                                  <strong>{netTotal.toFixed(2)}</strong>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </TableScrollWrapper>
                      </div>
                    </div>
                  </div>

                  <div className="col-12">
                    <div className="card">
                      <div className="card-body">
                        <FieldController
                          name="remarks"
                          type="textarea"
                          label="Additional Note / Remarks"
                          placeholder="Optional"
                          value={formData.remarks}
                          onChange={(v) => setFormData((p) => ({ ...p, remarks: String(v ?? '') }))}
                          containerClassName="mb-0"
                        />
                      </div>
                    </div>
                  </div>

                  {submitError && (
                    <div className="col-12">
                      <div className="alert alert-danger mb-2" role="alert">
                        {submitError}
                      </div>
                    </div>
                  )}

                  <div className="col-12 mt-3">
                    <div className="row g-2">
                      <div className="col-12 col-md-6">
                        <Button
                          type="button"
                          variant="light-primary"
                          size="medium"
                          className="w-100 w-md-auto"
                          onClick={() => navigate('/cart')}
                        >
                          &larr; Back
                        </Button>
                      </div>
                      <div className="col-12 col-md-6 d-flex justify-content-start justify-content-md-end">
                        <Button
                          type="submit"
                          variant="contained"
                          color="primary"
                          size="medium"
                          className="w-100 w-md-auto"
                          disabled={items.length === 0}
                        >
                          Proceed to Review
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
};
