/**
 * Shared UI class strings — Tailwind utilities with optional `pl-*` hooks
 * where index.css still targets descendants or page layout context.
 */

/* ── DataTable ── */
export const backdropHost = 'relative isolate pl-backdrop-host';

export const datatableHost =
  'min-h-48 overflow-hidden rounded-xl border border-slate-200 bg-white pl-datatable-host';

export const datatableScroll =
  'w-full overflow-auto [-webkit-overflow-scrolling:touch] pl-datatable-scroll pl-scroll-hide order-list-datatable app-scroll table-responsive';

export const datatableShell = 'flex w-full flex-col overflow-hidden';

/* ── Form controls (field chrome stays in index.css via .pl-input) ── */
export const formControlClass = 'form-control pl-input';
export const inputInvalid = '';

/* ── Page layout ── */
export const pageContainer = 'm-0 w-full max-w-full p-0';

export const pageContainerNarrow = 'mx-auto w-full max-w-lg';

export const pageContainerFull = 'w-full max-w-full';

export const pageHeader =
  'pl-page__header mb-5 flex flex-wrap items-start justify-between gap-4';

export const pageTitle = 'm-0 text-2xl font-bold leading-tight text-slate-900';

export const pageSubtitle = 'mt-1.5 mb-0 text-[0.9375rem] text-slate-500';

/* ── Content card ── */
export const contentCard =
  'pl-card rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_rgba(26,71,154,0.06)]';

export const contentCardHeader = 'pb-1';

export const contentCardTitle = 'm-0 text-lg font-semibold text-slate-900';

export const contentCardSubtitle = 'mt-1 mb-0 text-sm text-slate-500';

export const contentCardBody = 'px-6 py-5 pb-6';

export const contentCardBodyFlush = 'p-0';

/** MUI Card — same surface as contentCard; `!` overrides MUI defaults. */
export const muiCard =
  'pl-card !rounded-2xl !border !border-slate-200 !bg-white !shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_rgba(26,71,154,0.06)] font-sans';

export const muiCardHeader = 'pl-card__header !pb-1';

export const muiCardTitle = 'pl-card__title m-0 text-lg font-semibold text-slate-900';

/* ── Report summary totals bar ── */
export const reportTotalsSection = 'pl-report-summary-totals mb-6 w-full max-w-full shrink-0';

export const reportTotalsGrid =
  'pl-report-summary-totals__grid grid w-full grid-cols-1 items-stretch gap-4 min-[576px]:grid-cols-2 min-[1200px]:grid-cols-4';

/** @deprecated Same responsive grid as {@link reportTotalsGrid}. */
export const reportTotalsGridFour = '';

export const reportTotalsCard =
  'flex h-full min-h-[5.25rem] items-start gap-3 rounded-[14px] border border-slate-200 bg-white px-[1.125rem] py-4 shadow-[0_1px_3px_rgba(15,23,42,0.05),0_4px_12px_rgba(26,71,154,0.04)]';

const reportIconBase =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-lg';

export const reportIconAccent = {
  primary: `${reportIconBase} bg-[rgba(26,71,154,0.1)] text-[#0d7a5f]`,
  success: `${reportIconBase} bg-[rgba(34,197,94,0.12)] text-[#16a34a]`,
  warning: `${reportIconBase} bg-[rgba(245,158,11,0.12)] text-[#d97706]`,
  danger: `${reportIconBase} bg-[rgba(239,68,68,0.12)] text-[#dc2626]`,
  info: `${reportIconBase} bg-[rgba(59,130,246,0.12)] text-[#2563eb]`,
  indigo: `${reportIconBase} bg-[rgba(99,102,241,0.12)] text-[#4f46e5]`,
} as const;

export const reportTotalsMeta = 'flex min-w-0 flex-1 flex-col gap-[0.15rem]';

export const reportTotalsLabel = 'text-[0.8125rem] font-medium leading-snug text-slate-500';

export const reportTotalsValue = 'text-xl font-bold leading-tight text-slate-900';

export const reportTotalsSub = 'text-xs font-medium leading-snug text-slate-400';

/* ── Support page ── */
export const supportPageRoot =
  'support-page mx-auto w-full max-w-[88rem] min-w-0 pb-24 sm:pb-32 lg:pb-40';

export const supportPageSections = 'flex w-full min-w-0 flex-col gap-10 lg:gap-12';

export const supportPageGrid =
  'grid w-full min-w-0 grid-cols-1 items-stretch gap-6 md:gap-8 lg:grid-cols-2 lg:gap-8';

export const supportPanelWrap = 'flex w-full min-w-0 flex-1 flex-col';

export const supportPanelCard =
  'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_rgba(26,71,154,0.06)] ring-1 ring-slate-900/[0.04] transition-shadow hover:shadow-[0_4px_20px_rgba(26,71,154,0.08)]';

export const supportPanelMinHeight = 'min-h-[min(32rem,70vh)] lg:min-h-[34rem]';

export const supportTabsBar =
  'mb-8 flex w-full flex-wrap gap-2 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-sm';

export const supportTabButton =
  'flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 sm:px-5';

export const supportTabButtonActive =
  'bg-primary text-white shadow-md shadow-primary/25';

export const supportTabButtonInactive =
  'text-slate-600 hover:bg-slate-50 hover:text-slate-900';

export const supportHelpSection = 'w-full min-w-0 pt-2';

export const supportHelpHeading = 'mb-6 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl';

export const supportHelpTopicsGrid =
  'grid w-full grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-5 xl:gap-5';

export const supportHelpTopicCard =
  'group relative flex min-h-[10.5rem] w-full min-w-0 flex-col rounded-2xl border border-slate-200/90 bg-white p-5 text-start shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export const supportHelpTopicIcon =
  'flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105';

export const supportDisputeBodyScroll =
  'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-5 [-webkit-overflow-scrolling:touch] sm:px-6';

export const supportPanelHeader =
  'flex shrink-0 items-start gap-3 border-b border-slate-200 bg-gradient-to-b from-slate-50/80 to-white px-5 py-4 sm:px-6';

export const supportPanelIconWrap =
  'flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary';

export const supportPanelTitle = 'm-0 text-lg font-semibold leading-tight text-slate-900';

export const supportPanelSubtitle = 'mt-1 mb-0 text-sm leading-relaxed text-slate-500';

export const supportPanelBody = 'flex min-h-0 min-w-0 flex-1 flex-col px-5 py-5 sm:px-6';

export const supportPanelFooter =
  'shrink-0 border-t border-slate-200 bg-slate-50/60 px-5 py-4 sm:px-6';

export const supportFieldBlock = 'mb-5 last:mb-0';

export const supportChatMessages =
  'flex min-h-[14rem] flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto bg-gradient-to-b from-slate-50/90 to-slate-50/40 px-5 py-5 [-webkit-overflow-scrolling:touch] sm:min-h-[16rem] sm:px-6';

export const supportChatComposer =
  'flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15';

export const supportChatInput =
  'min-h-10 max-h-28 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-2 text-sm text-slate-900 shadow-none outline-none placeholder:text-slate-400 focus:ring-0 disabled:opacity-60';

/* ── Profile page ── */
export const profileDlItem =
  'grid grid-cols-1 items-start gap-1 border-b border-slate-100 py-3 last:border-b-0 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4 sm:gap-y-1 sm:py-2.5';

export const profileDt = 'm-0 text-[0.8125rem] font-semibold leading-snug text-slate-500';

export const profileDd = 'm-0 text-[0.9375rem] leading-snug text-slate-900 break-words';

export const profileActions =
  'mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4 max-sm:[&_.pl-btn]:min-w-[calc(50%-0.25rem)] max-sm:[&_.pl-btn]:flex-1 max-sm:[&_.pl-btn]:justify-center';

export const selectControlClass = 'form-select pl-input pl-select w-full';

/** Compact field in tables/cards — hides label/hint chrome */
export const fieldCompact = 'mb-0 [&_.pl-field__hint]:hidden';

/* ── Product entries table ── */
export const productEntriesLabel = 'mb-2 font-semibold text-slate-900';

export const productEntriesEmpty =
  'mb-0 rounded-lg border border-slate-200 bg-slate-50 px-5 py-5 text-center text-slate-500';

export const productEntriesTableWrap =
  'mb-3 hidden overflow-x-auto rounded-lg border border-slate-200 [-webkit-overflow-scrolling:touch] md:block';

export const productEntriesTable = 'mb-0 min-w-[720px] align-middle';

export const productEntriesTh =
  'whitespace-nowrap bg-slate-50 text-[0.8125rem] align-middle';

export const productEntriesCards = 'mb-3 flex flex-col gap-3 md:hidden';

export const productEntriesCard =
  'rounded-lg border border-slate-200 bg-white p-3.5';

export const productEntriesCardInvalid =
  'rounded-lg border border-red-500 bg-white p-3.5 shadow-[0_0_0_1px_rgba(220,53,69,0.15)]';

export const productEntriesSummary =
  'mb-3 overflow-hidden rounded-lg border border-slate-200';

export const productEntriesSummaryRow =
  'flex items-center justify-between gap-4 border-b border-slate-200 px-3.5 py-2 text-[0.9375rem] last:border-b-0';

export const productEntriesSummaryRowGrand =
  'flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-[0.9375rem] font-semibold last:border-b-0';

export const productEntriesErrorText =
  'mt-1 block max-w-[14rem] text-xs leading-snug text-red-600 whitespace-normal';

export const productEntriesHintText = 'mt-0.5 block text-xs text-slate-500';

export const productEntriesAvailZero = 'font-semibold text-red-600';
