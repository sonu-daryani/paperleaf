/**
 * Stock Summary – Stock In, Sale (stock out), Stock Return, Available per product.
 * Available = Stock In − Stock Out + Stock Return (completed / acknowledged only).
 */
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePatchSearchParams, useUrlQueryState } from '../hooks/useUrlQueryState';
import { catalogueApi } from '../services/catalogueApi';
import { Autocomplete, type AutocompleteOption } from '../components/molecules/Autocomplete';
import { authApi } from '../services/authApi';
import type { UserResponse } from '../services/authApi';
import { getUserBranchIds, getUserSubcentreIds } from '../utils/userEntity';
import { getStockSummary, type StockSummaryItemResponse } from '../services/stockReturnApi';
import { DataTable, type Column } from '../components/molecules/DataTable';
import { DirectoryEntityFilter } from '../components/molecules/DirectoryEntityFilter';
import { ReportSummaryTotalsBar, type ReportSummaryTotalCard } from '../components/molecules/ReportSummaryTotalsBar';
import {
  aggregateStockSummaryTotals,
  formatSummaryAmount,
  formatSummaryQty,
} from '../utils/reportSummaryTotals';
import { PageHeader } from '../components/page-layout';

type EntityType = 'branch' | 'subcentre' | 'hq';

export const StockSummaryPage = () => {
  const [rows, setRows] = useState<StockSummaryItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEntity, setUserEntity] = useState<{
    entityType: EntityType | 'multi';
    branchId?: number | string;
    subcentreId?: number | string;
  } | null>(null);
  const patchSearchParams = usePatchSearchParams();
  const [entityTypeRaw, setEntityTypeRaw] = useUrlQueryState('entity_type', 'hq');
  const [branchId, setBranchId] = useUrlQueryState('branch_id');
  const [subcentreId, setSubcentreId] = useUrlQueryState('subcentre_id');
  const [productId, setProductId] = useUrlQueryState('product_id');
  const entityType: EntityType =
    entityTypeRaw === 'branch' || entityTypeRaw === 'subcentre' || entityTypeRaw === 'hq'
      ? entityTypeRaw
      : 'hq';
  const setEntityType = useCallback(
    (et: EntityType) => {
      patchSearchParams({
        entity_type: et,
        branch_id: null,
        subcentre_id: null,
      });
      setEntityTypeRaw(et);
      setBranchId('');
      setSubcentreId('');
    },
    [patchSearchParams, setEntityTypeRaw, setBranchId, setSubcentreId]
  );
  const [productSearch, setProductSearch] = useState('');
  const [productOptions, setProductOptions] = useState<AutocompleteOption[]>([]);
  const [productLoading, setProductLoading] = useState(false);
  const productSearchSeq = useRef(0);
  const [searchParams] = useSearchParams();
  useEffect(() => {
    authApi.getCurrentUser().then((u: UserResponse) => {
      const et = (u.entityType ?? (u as { entity_type?: string })?.entity_type ?? '').toString().toLowerCase();
      let entityType: EntityType | 'multi' =
        et === 'branch' || et === 'subcentre' || et === 'hq' || et === 'multi' ? et : 'hq';
      const branchId = u.branchId ?? u.locationContext?.branchId ?? undefined;
      const subcentreId = u.subcentreId ?? u.locationContext?.subcentreId ?? undefined;
      const hasB = getUserBranchIds(u).length > 0;
      const hasS = getUserSubcentreIds(u).length > 0;
      if (entityType === 'multi' || (hasB && hasS)) {
        entityType = 'multi';
      } else if (hasB && entityType !== 'hq') {
        entityType = 'branch';
      } else if (hasS && entityType !== 'hq') {
        entityType = 'subcentre';
      }
      setUserEntity({ entityType, branchId, subcentreId });
      if (!searchParams.has('entity_type')) {
        if (entityType === 'branch' || entityType === 'multi') setEntityType('branch');
        else if (entityType === 'subcentre') setEntityType('subcentre');
        else if (entityType === 'hq') setEntityType('hq');
      }
      const urlHasBranch = searchParams.has('branch_id');
      const urlHasSc = searchParams.has('subcentre_id');
      if ((entityType === 'branch' || entityType === 'multi') && branchId != null && !urlHasBranch) {
        setBranchId(String(branchId));
      }
      if (entityType === 'subcentre' && subcentreId != null && !urlHasSc) {
        setSubcentreId(String(subcentreId));
      }
    }).catch(() => setUserEntity(null));
  }, [searchParams, setEntityType, setBranchId, setSubcentreId]);

  useEffect(() => {
    const seq = ++productSearchSeq.current;
    const timer = window.setTimeout(() => {
      setProductLoading(true);
      catalogueApi
        .getProducts(undefined, false, 1, 40, productSearch.trim() || undefined)
        .then((res) => {
          if (seq !== productSearchSeq.current) return;
          const items = (res.items ?? []).map((p) => ({
            value: String(p.integerId ?? p.id),
            label: [p.code, p.name].filter(Boolean).join(' – ') || `Product #${p.integerId ?? p.id}`,
          }));
          setProductOptions(items);
        })
        .catch(() => {
          if (seq === productSearchSeq.current) setProductOptions([]);
        })
        .finally(() => {
          if (seq === productSearchSeq.current) setProductLoading(false);
        });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [productSearch]);

  const load = useCallback(async () => {
    if (!userEntity) return;
    setLoading(true);
    setError(null);
    try {
      let et: EntityType = entityType;
      let bid: number | string | undefined;
      let sid: number | string | undefined;
      if (userEntity.entityType === 'branch' || userEntity.entityType === 'multi') {
        et = 'branch';
        // Multi-assignment: omit branch_id so the API aggregates all assigned branches
        bid =
          userEntity.entityType === 'multi'
            ? undefined
            : userEntity.branchId != null
              ? String(userEntity.branchId)
              : undefined;
      } else if (userEntity.entityType === 'subcentre') {
        et = 'subcentre';
        sid = userEntity.subcentreId != null ? String(userEntity.subcentreId) : undefined;
      } else {
        bid = entityType === 'branch' && branchId !== '' ? branchId : undefined;
        sid = entityType === 'subcentre' && subcentreId !== '' ? subcentreId : undefined;
      }
      const list = await getStockSummary({
        entity_type: et,
        branch_id: bid,
        subcentre_id: sid,
        product_id: productId !== '' ? productId : undefined,
      });
      setRows(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load stock summary');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [userEntity, entityType, branchId, subcentreId, productId]);

  useEffect(() => {
    load();
  }, [load]);

  const isHq = userEntity?.entityType === 'hq';
  const canChangeFilter = isHq;

  const totals = useMemo(() => aggregateStockSummaryTotals(rows), [rows]);

  const totalCards: ReportSummaryTotalCard[] = useMemo(
    () => [
      {
        id: 'stock-in',
        label: 'Total Stock In',
        primaryValue: formatSummaryQty(totals.stockInQty),
        secondaryValue: `₹${formatSummaryAmount(totals.stockInAmount)}`,
        accent: 'primary',
        icon: 'ti-arrow-down-left',
      },
      {
        id: 'sale',
        label: 'Total Sale (Stock Out)',
        primaryValue: formatSummaryQty(totals.saleQty),
        secondaryValue: `₹${formatSummaryAmount(totals.saleAmount)}`,
        accent: 'info',
        icon: 'ti-shopping-cart',
      },
      {
        id: 'stock-return',
        label: 'Total Stock Return',
        primaryValue: formatSummaryQty(totals.stockReturnQty),
        secondaryValue: `₹${formatSummaryAmount(totals.stockReturnAmount)}`,
        accent: 'warning',
        icon: 'ti-arrow-back-up',
      },
      {
        id: 'balance',
        label: 'Total Balance (Available)',
        primaryValue: formatSummaryQty(totals.availableQty),
        secondaryValue: `₹${formatSummaryAmount(totals.availableAmount)}`,
        accent: 'success',
        icon: 'ti-scale',
      },
    ],
    [totals]
  );

  const filterToolbar = (showEntityFilters: boolean) => (
    <div className="pl-report-summary-page__toolbar" role="search">
      <div className="pl-report-summary-page__toolbar-group pl-report-summary-page__toolbar-group--primary">
        {showEntityFilters && (
          <div className="pl-report-summary-page__toolbar-field pl-report-summary-page__toolbar-field--entity">
            <label className="form-label small mb-0" htmlFor="stock-summary-entity">
              Entity
            </label>
            <select
              id="stock-summary-entity"
              className="form-select pl-input pl-select"
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value as EntityType);
                setBranchId('');
                setSubcentreId('');
              }}
            >
              <option value="hq">HQ</option>
              <option value="branch">Branch</option>
              <option value="subcentre">Subcentre</option>
            </select>
          </div>
        )}
        {showEntityFilters && entityType === 'branch' && (
          <DirectoryEntityFilter
            kind="branch"
            label="Branch"
            allLabel="All branches"
            value={branchId}
            onChange={setBranchId}
            enabled={canChangeFilter}
            className="pl-report-summary-page__toolbar-field--directory"
          />
        )}
        {showEntityFilters && entityType === 'subcentre' && (
          <DirectoryEntityFilter
            kind="subcentre"
            label="Subcentre"
            allLabel="All subcentres"
            value={subcentreId}
            onChange={setSubcentreId}
            enabled={canChangeFilter}
            className="pl-report-summary-page__toolbar-field--directory"
          />
        )}
      </div>
      <div className="pl-report-summary-page__toolbar-group pl-report-summary-page__toolbar-group--secondary">
        <div className="pl-report-summary-page__toolbar-field pl-report-summary-page__toolbar-field--product">
          <Autocomplete
            label="Product"
            placeholder="All products"
            options={productOptions}
            value={productId}
            onChange={(v) => setProductId(v != null && v !== '' ? String(v) : '')}
            inputValue={productSearch}
            onInputChange={(v, reason) => {
              if (reason === 'input' || reason === 'clear') setProductSearch(v);
              if (reason === 'clear') setProductId('');
            }}
            loading={productLoading}
            disabled={loading}
          />
        </div>
      </div>
    </div>
  );


  const columns: Column<StockSummaryItemResponse>[] = [
    { key: 'productCode', label: 'Product Code' },
    { key: 'productName', label: 'Product Name' },
    { key: 'stockInQty', label: 'Stock In', align: 'right', render: (r) => String(r.stockInQty) },
    { key: 'stockInAmount', label: 'Stock In Amount', align: 'right', render: (r) => formatSummaryAmount(r.stockInAmount) },
    { key: 'saleQty', label: 'Sale (Stock Out)', align: 'right', render: (r) => String(r.saleQty) },
    { key: 'saleAmount', label: 'Sale Amount', align: 'right', render: (r) => formatSummaryAmount(r.saleAmount) },
    { key: 'stockReturnQty', label: 'Stock Return', align: 'right', render: (r) => String(r.stockReturnQty) },
    { key: 'stockReturnAmount', label: 'Stock Return Amount', align: 'right', render: (r) => formatSummaryAmount(r.stockReturnAmount) },
    { key: 'availableQty', label: 'Available Stock', align: 'right', render: (r) => String(r.availableQty) },
    { key: 'availableAmount', label: 'Available Amount', align: 'right', render: (r) => formatSummaryAmount(r.availableAmount) },
  ];

  return (
    <div className="container-fluid pt-3 pl-report-summary-page">
      <PageHeader className="mb-4" title="Stock Summary" />

      {filterToolbar(canChangeFilter)}

      {!canChangeFilter && filterToolbar(false)}

      {!canChangeFilter && userEntity && (
        <p className="text-muted small mb-3">
          Showing stock summary for your {userEntity.entityType}:{' '}
          {userEntity.entityType === 'branch' && userEntity.branchId != null && `Branch #${userEntity.branchId}`}
          {userEntity.entityType === 'subcentre' && userEntity.subcentreId != null && `Subcentre #${userEntity.subcentreId}`}
        </p>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <ReportSummaryTotalsBar cards={totalCards} loading={loading} />

      <section className="pl-report-summary-page__table" aria-label="Stock summary table">
        <DataTable
          columns={columns}
          data={rows}
          keyExtractor={(r) => String(r.productId)}
          isLoading={loading}
          viewportScroll={false}
          emptyMessage={rows.length === 0 && !loading ? 'No stock summary for the selected entity.' : undefined}
        />
      </section>
    </div>
  );
};
