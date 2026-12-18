import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi } from '../../services/analyticsApi';
import type { AnalyticsOverview, AnalyticsRange, Kpi, TrendPoint } from '../../services/analyticsApi';
import { cn } from '../../utils/cn';

const COLORS = ['#0d7a5f', '#34b38f', '#f59e0b', '#3b82f6', '#8b5cf6', '#ef4444', '#64748b'];
const RANGES: { key: AnalyticsRange; label: string }[] = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
  { key: '1y', label: '1Y' },
];

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  pending_ack_request_to: 'Awaiting acknowledge',
  in_progress: 'In progress',
  dispatch: 'Dispatched',
  in_transit: 'In transit',
  delivered: 'Delivered',
  pending_ack_receive: 'Awaiting receipt',
  completed: 'Completed',
};
const STATUS_COLOR: Record<string, string> = {
  completed: '#0d7a5f',
  pending_ack_request_to: '#f59e0b',
  in_progress: '#3b82f6',
  dispatch: '#8b5cf6',
  in_transit: '#6366f1',
  delivered: '#34b38f',
  pending_ack_receive: '#ef4444',
  draft: '#94a3b8',
};

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const compact = (n: number) =>
  new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const compactInr = (n: number) => `₹${compact(n)}`;

function tickLabel(date: string, bucket: AnalyticsOverview['bucket']) {
  const d = new Date(date + 'T00:00:00Z');
  if (bucket === 'month') return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function duration(hours: number) {
  if (!hours) return '—';
  if (hours < 48) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} d`;
}

interface KpiCardProps {
  label: string;
  icon: string;
  kpi: Kpi;
  format: (n: number) => string;
  spark?: number[];
  /** Lower is better (pending, fulfilment time). */
  invert?: boolean;
  noDelta?: boolean;
  color: string;
  onClick: () => void;
}

const KpiCard = ({ label, icon, kpi, format, spark, invert, noDelta, color, onClick }: KpiCardProps) => {
  const delta = kpi.previous ? ((kpi.value - kpi.previous) / kpi.previous) * 100 : kpi.value ? 100 : 0;
  const up = delta > 0;
  const good = delta === 0 ? null : invert ? !up : up;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex cursor-pointer flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[0.8rem] font-medium text-slate-500">
          <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: `${color}1f`, color }}>
            <i className={cn('ti', icon)} aria-hidden />
          </span>
          {label}
        </span>
        {!noDelta && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[0.7rem] font-semibold',
              good === null && 'bg-slate-100 text-slate-500',
              good === true && 'bg-emerald-50 text-emerald-700',
              good === false && 'bg-rose-50 text-rose-600',
            )}
            title={`Previous period: ${format(kpi.previous)}`}
          >
            {delta === 0 ? '0%' : `${up ? '▲' : '▼'} ${Math.abs(delta).toFixed(0)}%`}
          </span>
        )}
      </span>
      <span className="flex items-end justify-between gap-2">
        <span className="text-2xl font-bold leading-none text-slate-900">{format(kpi.value)}</span>
        {spark && spark.length > 1 && (
          <span className="h-9 w-24">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spark.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`spark-${label}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} fill={`url(#spark-${label})`} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </span>
        )}
      </span>
    </button>
  );
};

const Card = ({
  title,
  subtitle,
  actions,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) => (
  <section className={cn('flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm', className)}>
    <header className="mb-3 flex items-start justify-between gap-2">
      <span>
        <h3 className="m-0 text-[0.95rem] font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="m-0 mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </span>
      {actions}
    </header>
    {children}
  </section>
);

const Segmented = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { key: T; label: string }[];
  onChange: (v: T) => void;
}) => (
  <span className="inline-flex rounded-lg bg-slate-100 p-0.5" role="tablist">
    {options.map((o) => (
      <button
        key={o.key}
        type="button"
        role="tab"
        aria-selected={value === o.key}
        onClick={() => onChange(o.key)}
        className={cn(
          'cursor-pointer rounded-md border-0 px-2.5 py-1 text-xs font-semibold transition',
          value === o.key ? 'bg-white text-emerald-800 shadow-sm' : 'bg-transparent text-slate-500 hover:text-slate-800',
        )}
      >
        {o.label}
      </button>
    ))}
  </span>
);

const Empty = ({ text }: { text: string }) => (
  <p className="m-0 grid min-h-[11rem] place-items-center text-center text-sm text-slate-400">{text}</p>
);

const tooltipStyle = {
  borderRadius: 10,
  border: '1px solid #e2e8f0',
  boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
  fontSize: 12,
};

export const AnalyticsSection = () => {
  const navigate = useNavigate();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trendMetric, setTrendMetric] = useState<'requisitions' | 'value'>('requisitions');
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  const load = useCallback(async (r: AnalyticsRange) => {
    setLoading(true);
    try {
      setData(await analyticsApi.overview(r));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(range);
  }, [range, load]);

  const trend: TrendPoint[] = useMemo(() => data?.trend ?? [], [data]);
  const spark = (key: keyof TrendPoint) => trend.map((t) => Number(t[key]));
  const totalStatus = data?.statusBreakdown.reduce((s, x) => s + x.count, 0) ?? 0;
  const totalCategory = data?.categoryMix.reduce((s, x) => s + x.value, 0) ?? 0;
  const scopeLabel = data ? { hq: 'All of HQ', subcentre: 'Your sub-centre', branch: 'Your branch' }[data.scope] : '';

  return (
    <section className="pl-dashboard__section" aria-label="Analytics">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <span>
          <h2 className="m-0 text-2xl font-bold text-slate-900">Analytics</h2>
          <p className="m-0 mt-1 text-sm text-slate-500">
            {scopeLabel}
            {data && (
              <>
                {' · '}
                {new Date(data.from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} to{' '}
                {new Date(data.to).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                {' · changes compare with the period before'}
              </>
            )}
          </p>
        </span>
        <span className="flex items-center gap-2">
          <Segmented value={range} options={RANGES} onChange={setRange} />
          <button
            type="button"
            onClick={() => void load(range)}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-emerald-500"
            title="Refresh"
            aria-label="Refresh analytics"
          >
            <i className={cn('ti ti-refresh', loading && 'animate-spin')} aria-hidden />
          </button>
        </span>
      </header>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      {!data && loading && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      )}

      {data && (
        <div className={cn('transition-opacity', loading && 'opacity-60')}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Requisitions" icon="ti-file-text" color="#0d7a5f" kpi={data.kpis.requisitions} format={(n) => n.toLocaleString('en-IN')} spark={spark('requisitions')} onClick={() => navigate('/listings')} />
            <KpiCard label="Order value" icon="ti-currency-rupee" color="#3b82f6" kpi={data.kpis.orderValue} format={compactInr} spark={spark('value')} onClick={() => navigate('/listings')} />
            <KpiCard label="Completion rate" icon="ti-circle-check" color="#34b38f" kpi={data.kpis.completionRate} format={(n) => `${n}%`} spark={spark('completed')} onClick={() => navigate('/listings?status=completed')} />
            <KpiCard label="Avg fulfilment time" icon="ti-clock-hour-4" color="#8b5cf6" kpi={data.kpis.avgFulfilmentHours} format={duration} invert onClick={() => navigate('/listings?status=completed')} />
            <KpiCard label="Open requisitions" icon="ti-hourglass" color="#f59e0b" kpi={data.kpis.pending} format={(n) => n.toLocaleString('en-IN')} invert onClick={() => navigate('/listings?status=pending_ack_request_to')} />
            <KpiCard label="Completed" icon="ti-package" color="#0d7a5f" kpi={data.kpis.completed} format={(n) => n.toLocaleString('en-IN')} onClick={() => navigate('/listings?status=completed')} />
            <KpiCard label="Payments received" icon="ti-cash" color="#0d7a5f" kpi={data.kpis.paymentsReceived} format={compactInr} spark={spark('received')} onClick={() => navigate('/payment-ledger')} />
            <KpiCard label="Payments awaiting" icon="ti-clock-hour-4" color="#ef4444" kpi={data.kpis.paymentsAwaiting} format={compactInr} noDelta spark={spark('awaiting')} onClick={() => navigate('/payment-ledger?status=pending_ack')} />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Card
              className="lg:col-span-2"
              title="Requisition activity"
              subtitle={trendMetric === 'requisitions' ? 'Created vs completed per ' + data.bucket : 'Order value per ' + data.bucket}
              actions={
                <Segmented
                  value={trendMetric}
                  options={[
                    { key: 'requisitions', label: 'Count' },
                    { key: 'value', label: 'Value' },
                  ]}
                  onChange={setTrendMetric}
                />
              }
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  {trendMetric === 'requisitions' ? (
                    <ComposedChart data={trend} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(d) => tickLabel(d, data.bucket)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => tickLabel(String(d), data.bucket)} />
                      <Bar dataKey="requisitions" name="Created" fill="#9bdcc3" radius={[4, 4, 0, 0]} />
                      <Line type="monotone" dataKey="completed" name="Completed" stroke="#0d7a5f" strokeWidth={2.25} dot={false} activeDot={{ r: 4 }} />
                    </ComposedChart>
                  ) : (
                    <AreaChart data={trend} margin={{ top: 6, right: 8, bottom: 0, left: -6 }}>
                      <defs>
                        <linearGradient id="valueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0d7a5f" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#0d7a5f" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(d) => tickLabel(d, data.bucket)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis tickFormatter={compactInr} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => tickLabel(String(d), data.bucket)} formatter={(v) => [inr(Number(v)), 'Order value']} />
                      <Area type="monotone" dataKey="value" stroke="#0d7a5f" strokeWidth={2.25} fill="url(#valueFill)" />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Status mix" subtitle="Click a slice to filter requisitions">
              {totalStatus === 0 ? (
                <Empty text="No requisitions in this period" />
              ) : (
                <>
                  <div className="relative h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.statusBreakdown}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={52}
                          outerRadius={78}
                          paddingAngle={2}
                          onMouseEnter={(_, i) => setActiveStatus(data.statusBreakdown[i]?.status ?? null)}
                          onMouseLeave={() => setActiveStatus(null)}
                          onClick={(_, i) => navigate(`/listings?status=${data.statusBreakdown[i].status}`)}
                          cursor="pointer"
                        >
                          {data.statusBreakdown.map((s) => (
                            <Cell key={s.status} fill={STATUS_COLOR[s.status] ?? '#64748b'} opacity={activeStatus && activeStatus !== s.status ? 0.45 : 1} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [v, STATUS_LABEL[String(n)] ?? n]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <span className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                      <span>
                        <span className="block text-2xl font-bold leading-none text-slate-900">{totalStatus}</span>
                        <span className="text-[0.7rem] text-slate-500">requisitions</span>
                      </span>
                    </span>
                  </div>
                  <ul className="m-0 mt-2 grid list-none grid-cols-2 gap-x-3 gap-y-1 p-0 text-xs">
                    {data.statusBreakdown.map((s) => (
                      <li
                        key={s.status}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded px-1 hover:bg-slate-50"
                        onMouseEnter={() => setActiveStatus(s.status)}
                        onMouseLeave={() => setActiveStatus(null)}
                        onClick={() => navigate(`/listings?status=${s.status}`)}
                      >
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s.status] ?? '#64748b' }} />
                          {STATUS_LABEL[s.status] ?? s.status}
                        </span>
                        <b className="text-slate-800">{s.count}</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>

            <Card className="lg:col-span-2" title="Payments" subtitle="Acknowledged vs still awaiting acknowledgement">
              {trend.every((t) => !t.received && !t.awaiting) ? (
                <Empty text="No payments in this period" />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trend} margin={{ top: 6, right: 8, bottom: 0, left: -6 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(d) => tickLabel(d, data.bucket)} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} minTickGap={18} />
                      <YAxis tickFormatter={compactInr} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => tickLabel(String(d), data.bucket)} formatter={(v) => inr(Number(v))} />
                      <Bar dataKey="received" name="Received" stackId="p" fill="#0d7a5f" />
                      <Bar dataKey="awaiting" name="Awaiting" stackId="p" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title="Order flows" subtitle="Requisitions by route">
              {data.flowBreakdown.length === 0 ? (
                <Empty text="No requisitions in this period" />
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {data.flowBreakdown.map((f, i) => {
                    const max = Math.max(...data.flowBreakdown.map((x) => x.count));
                    return (
                      <li key={f.flow}>
                        <span className="mb-1 flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{f.flow}</span>
                          <span className="text-slate-500">
                            {f.count} · {compactInr(f.value)}
                          </span>
                        </span>
                        <span className="block h-2 overflow-hidden rounded-full bg-slate-100">
                          <span className="block h-full rounded-full" style={{ width: `${(f.count / max) * 100}%`, background: COLORS[i % COLORS.length] }} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card title="Top products" subtitle="Units in completed requisitions">
              {data.topProducts.length === 0 ? (
                <Empty text="Nothing completed in this period" />
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topProducts} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 11, fill: '#475569' }} tickLine={false} axisLine={false} tickFormatter={(n: string) => (n.length > 15 ? n.slice(0, 14) + '…' : n)} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v, _n, p) => [`${v} units · ${inr(p.payload.value)}`, p.payload.code]} />
                      <Bar dataKey="quantity" radius={[0, 4, 4, 0]} cursor="pointer" onClick={() => navigate('/products')}>
                        {data.topProducts.map((_, i) => (
                          <Cell key={i} fill={i === 0 ? '#0d7a5f' : '#34b38f'} opacity={1 - i * 0.1} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card title="Sales by category" subtitle="Value of completed requisitions">
              {totalCategory === 0 ? (
                <Empty text="Nothing completed in this period" />
              ) : (
                <>
                  <div className="h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.categoryMix} dataKey="value" nameKey="category" outerRadius={70} paddingAngle={1}>
                          {data.categoryMix.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={(v) => inr(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-xs">
                    {data.categoryMix.map((c, i) => (
                      <li key={c.category} className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                          {c.category}
                        </span>
                        <b className="text-slate-800">{Math.round((c.value / totalCategory) * 100)}%</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Card>

            <Card title="Lowest stock" subtitle="Titles you hold the fewest copies of">
              {data.lowStock.length === 0 ? (
                <Empty text="No stock recorded yet" />
              ) : (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {data.lowStock.map((p) => {
                    const max = Math.max(...data.lowStock.map((x) => x.quantity), 1);
                    return (
                      <li key={p.productId}>
                        <span className="mb-1 flex justify-between text-xs">
                          <span className="font-medium text-slate-700">{p.name}</span>
                          <b className="text-slate-800">{p.quantity}</b>
                        </span>
                        <span className="block h-2 overflow-hidden rounded-full bg-slate-100">
                          <span className="block h-full rounded-full bg-amber-400" style={{ width: `${Math.max(6, (p.quantity / max) * 100)}%` }} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card className="lg:col-span-3" title="Recent requisitions" subtitle="Latest activity you can see">
              {data.recent.length === 0 ? (
                <Empty text="No requisitions yet" />
              ) : (
                <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 md:grid-cols-2">
                  {data.recent.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/details/${r.id}`)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-left hover:border-emerald-300 hover:bg-white"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800">{r.invoiceNum ?? r.reference ?? `#${r.id}`}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {r.flow} · {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-sm font-semibold text-slate-800">{inr(r.value)}</span>
                          <span className="rounded-full px-2 py-0.5 text-[0.65rem] font-semibold text-white" style={{ background: STATUS_COLOR[r.status] ?? '#64748b' }}>
                            {STATUS_LABEL[r.status] ?? r.status}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </section>
  );
};
