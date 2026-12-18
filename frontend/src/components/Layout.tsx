import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { Loader } from './Loader';
import { FloatingSupportChat } from './support/FloatingSupportChat';
import { useSidebarCollapsed } from '../hooks/useSidebarCollapsed';
import { SidebarProvider } from '../contexts/SidebarContext';
import { cn } from '../utils/cn';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  const sidebar = useSidebarCollapsed();

  return (
    <SidebarProvider value={sidebar}>
      <div
        className={cn(
          'app-wrapper pl-app-layout',
          sidebar.collapsed && 'pl-app-layout--sidebar-collapsed',
          sidebar.isMobile && 'pl-app-layout--mobile',
          sidebar.isMobile && sidebar.mobileOpen && 'pl-app-layout--drawer-open'
        )}
      >
        <Loader />
        <Sidebar
          collapsed={sidebar.collapsed}
          isMobile={sidebar.isMobile}
          onToggleCollapse={sidebar.toggle}
          onNavigate={sidebar.closeMobile}
        />
        {sidebar.isMobile && sidebar.mobileOpen && (
          <button
            type="button"
            className="pl-sidebar-backdrop"
            onClick={sidebar.closeMobile}
            aria-label="Close menu"
          />
        )}
        <div className="pl-app-main" role="region" aria-label="Main">
          <header className="pl-app-main__topnav">
            <Navbar />
          </header>
          <main className="pl-app-main__content pl-app-main__content-box pl-page pl-app-content">
            <div className="pl-page__body pl-scroll-hide">{children}</div>
          </main>
          <footer className="pl-app-main__footer">
            <Footer />
          </footer>
        </div>
        <FloatingSupportChat />
      </div>
    </SidebarProvider>
  );
};
