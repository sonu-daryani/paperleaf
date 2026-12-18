import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { pageContainer, pageContainerFull, pageContainerNarrow } from '../../lib/uiClasses';

export interface PageContainerProps {
  children: ReactNode;
  className?: string;
  /** narrow = forms/settings; wide = tables (default) */
  width?: 'default' | 'narrow' | 'full';
}

export const PageContainer = ({
  children,
  className,
  width = 'default',
}: PageContainerProps) => (
  <section
    className={cn(
      pageContainer,
      width === 'narrow' && pageContainerNarrow,
      width === 'full' && pageContainerFull,
      className
    )}
  >
    {children}
  </section>
);
