import { cn } from '../../../utils/cn';
import {
  reportIconAccent,
  reportTotalsCard,
  reportTotalsGrid,
  reportTotalsGridFour,
  reportTotalsLabel,
  reportTotalsMeta,
  reportTotalsSection,
  reportTotalsSub,
  reportTotalsValue,
} from '../../../lib/uiClasses';

export type ReportSummaryAccent = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'indigo';

export interface ReportSummaryTotalCard {
  id: string;
  label: string;
  primaryValue: string;
  secondaryValue?: string;
  accent?: ReportSummaryAccent;
  icon?: string;
}

export interface ReportSummaryTotalsBarProps {
  cards: ReportSummaryTotalCard[];
  loading?: boolean;
  className?: string;
}

export function ReportSummaryTotalsBar({ cards, loading = false, className }: ReportSummaryTotalsBarProps) {
  return (
    <section className={cn(reportTotalsSection, className)} aria-label="Summary totals">
      <div className={cn(reportTotalsGrid, reportTotalsGridFour)}>
        {cards.map((card) => (
          <div key={card.id} className={reportTotalsCard}>
            {card.icon ? (
              <span
                className={card.accent ? reportIconAccent[card.accent] : reportIconAccent.primary}
                aria-hidden
              >
                <i className={cn('ti', card.icon)} />
              </span>
            ) : null}
            <div className={reportTotalsMeta}>
              <span className={reportTotalsLabel}>{card.label}</span>
              <span className={reportTotalsValue}>{loading ? '—' : card.primaryValue}</span>
              {card.secondaryValue ? (
                <span className={reportTotalsSub}>{loading ? '—' : card.secondaryValue}</span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
