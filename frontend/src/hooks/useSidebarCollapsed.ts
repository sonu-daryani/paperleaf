import { useCallback, useEffect, useState } from 'react';
import { useMediaQuery } from './useMediaQuery';

const STORAGE_KEY = 'pl_sidebar_desktop_collapsed';
const MOBILE_QUERY = '(max-width: 991px)';

function getDesktopCollapsedDefault(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) return stored === 'true';
  } catch {
    /* ignore */
  }
  return false;
}

export function useSidebarCollapsed() {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const [desktopCollapsed, setDesktopCollapsed] = useState(getDesktopCollapsedDefault);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);

  useEffect(() => {
    if (!isMobile) {
      try {
        localStorage.setItem(STORAGE_KEY, String(desktopCollapsed));
      } catch {
        /* ignore */
      }
    }
  }, [desktopCollapsed, isMobile]);

  /** Desktop: narrow rail. Mobile: drawer closed. */
  const collapsed = isMobile ? !mobileOpen : desktopCollapsed;

  const toggle = useCallback(() => {
    if (isMobile) {
      setMobileOpen((open) => !open);
    } else {
      setDesktopCollapsed((c) => !c);
    }
  }, [isMobile]);

  const closeMobile = useCallback(() => {
    if (isMobile) setMobileOpen(false);
  }, [isMobile]);

  return {
    collapsed,
    toggle,
    isMobile,
    mobileOpen,
    desktopCollapsed,
    closeMobile,
  };
}
