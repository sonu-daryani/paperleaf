import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import {
  contentCard,
  contentCardBody,
  contentCardBodyFlush,
  contentCardHeader,
  contentCardSubtitle,
  contentCardTitle,
} from '../../lib/uiClasses';

export interface ContentCardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
  bodyClassName?: string;
  /** Remove default padding (e.g. for tables). */
  flush?: boolean;
}

/** Page section card — matches login card elevation and radius. */
export const ContentCard = ({
  children,
  title,
  subtitle,
  className,
  bodyClassName,
  flush,
}: ContentCardProps) => (
  <article className={cn(contentCard, className)}>
    {(title || subtitle) && (
      <header className={contentCardHeader}>
        {title && <h2 className={contentCardTitle}>{title}</h2>}
        {subtitle && <p className={contentCardSubtitle}>{subtitle}</p>}
      </header>
    )}
    <section className={cn(contentCardBody, flush && contentCardBodyFlush, bodyClassName)}>
      {children}
    </section>
  </article>
);
