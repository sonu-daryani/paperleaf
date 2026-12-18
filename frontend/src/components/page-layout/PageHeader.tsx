import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { pageHeader, pageSubtitle, pageTitle } from '../../lib/uiClasses';

export interface PageHeaderProps {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export const PageHeader = ({ title, subtitle, actions, className }: PageHeaderProps) => (
  <header className={cn(pageHeader, className)}>
    <section className="min-w-0">
      <h1 className={pageTitle}>{title}</h1>
      {subtitle != null && subtitle !== '' && (
        typeof subtitle === 'string' ? (
          <p className={pageSubtitle}>{subtitle}</p>
        ) : (
          <div className={pageSubtitle}>{subtitle}</div>
        )
      )}
    </section>
    {actions && <section className="flex shrink-0 flex-wrap items-center gap-2">{actions}</section>}
  </header>
);
