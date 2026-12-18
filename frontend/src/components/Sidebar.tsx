import { Link, useLocation } from 'react-router-dom';
import { Fragment, useRef, useState, useMemo, useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  MENU_CONFIG,
  TOP_LEVEL_MENU_LINKS,
  ROUTES,
  isRoute,
  isLink,
  ROUTE_PERMISSIONS,
  menuEntityMatches,
  type MenuItem,
  type MenuSection,
} from '../utils/paths';
import { DIRECTORY_TABS, directoryUrl } from '../utils/directoryNavigation';
import { USER_MANAGEMENT_TABS, userManagementUrl } from '../utils/userManagementNavigation';
import type { RootState } from '../app/store';
import { cn } from '../utils/cn';
import { TruncatedTooltipLabel } from './atoms/TruncatedTooltipLabel';

const SECTION_ICONS: Record<string, string> = {
  masters: 'ti-database',
  'user-management': 'ti-users',
  collections: 'ti-books',
  transactions: 'ti-arrows-exchange',
  reports: 'ti-chart-bar',
  account: 'ti-user-circle',
};

const DIRECTORY_ITEM_ICONS: Record<string, string> = Object.fromEntries(
  DIRECTORY_TABS.map((tab) => [directoryUrl({ tab: tab.id }), tab.icon])
);

const USER_MANAGEMENT_ITEM_ICONS: Record<string, string> = Object.fromEntries(
  USER_MANAGEMENT_TABS.map((tab) => [userManagementUrl(tab.id), tab.icon])
);

const ITEM_ICONS: Record<string, string> = {
  [ROUTES.DIRECTORY]: 'ti-sitemap',
  [ROUTES.USER_MANAGEMENT]: 'ti-users',
  ...DIRECTORY_ITEM_ICONS,
  ...USER_MANAGEMENT_ITEM_ICONS,
  [ROUTES.VENDORS]: 'ti-building-store',
  [ROUTES.CATEGORIES]: 'ti-category',
  [ROUTES.PRODUCTS]: 'ti-package',
  [ROUTES.STOCK_IN]: 'ti-package-import',
  [ROUTES.LISTINGS]: 'ti-file-text',
  [ROUTES.LISTINGS_SC_HQ]: 'ti-file-arrow-right',
  [ROUTES.LISTINGS_BRANCH_SC]: 'ti-file-arrow-left',
  [ROUTES.LISTINGS_HQ_VENDOR]: 'ti-building-store',
  [ROUTES.PAYMENT_LEDGER]: 'ti-cash',
  [ROUTES.STOCK_RETURN]: 'ti-arrow-back-up',
  [ROUTES.STOCK_RETURN_BR_SC]: 'ti-arrow-back-up',
  [ROUTES.STOCK_RETURN_SC_HQ]: 'ti-arrow-back',
  [ROUTES.STOCK_SUMMARY]: 'ti-chart-dots',
  [ROUTES.PUBLICATION_PAYMENTS_SC_HQ]: 'ti-receipt',
  [ROUTES.PUBLICATION_PAYMENTS_BR_SC]: 'ti-receipt-2',
  [ROUTES.PAYMENT_SUMMARY]: 'ti-report-money',
  [ROUTES.PROFILE]: 'ti-user',
  [ROUTES.CHANGE_PASSWORD]: 'ti-lock',
  [ROUTES.SELECTION]: 'ti-layout-grid',
  [ROUTES.SUPPORT]: 'ti-lifebuoy',
};

function getItemIcon(path: string): string {
  return ITEM_ICONS[path] ?? 'ti-circle-dot';
}

function isPathActive(currentPath: string, currentSearch: string, itemPath: string): boolean {
  if (itemPath.includes('?')) {
    return `${currentPath}${currentSearch}` === itemPath;
  }
  if (itemPath === ROUTES.LISTINGS) {
    return currentPath === ROUTES.LISTINGS && !currentSearch;
  }
  if (itemPath === ROUTES.STOCK_RETURN) {
    return currentPath === ROUTES.STOCK_RETURN && !currentSearch;
  }
  return currentPath === itemPath;
}

function hasMenuChildren(item: MenuItem): item is MenuItem & { children: MenuItem[] } {
  return Array.isArray(item.children) && item.children.length > 0;
}

function menuItemKey(sectionId: string, item: MenuItem, parentKey = ''): string {
  const base = parentKey ? `${parentKey}/${item.label}` : `${sectionId}-${item.label}`;
  return base;
}

function isMenuGroupActive(item: MenuItem, pathname: string, search: string): boolean {
  if (!hasMenuChildren(item)) return false;
  return item.children.some((child) => {
    if (hasMenuChildren(child)) {
      return isMenuGroupActive(child, pathname, search);
    }
    return isRoute(child) && child.path != null && isPathActive(pathname, search, child.path);
  });
}

function flattenMenuLeaves(items: MenuItem[]): Array<MenuItem & { path: string }> {
  return items.flatMap((item) => {
    if (hasMenuChildren(item)) return flattenMenuLeaves(item.children);
    if (isRoute(item) && item.path) return [{ ...item, path: item.path }];
    return [];
  });
}

function forEachMenuGroup(
  items: MenuItem[],
  sectionId: string,
  callback: (key: string, item: MenuItem) => void,
  parentKey = ''
): void {
  items.forEach((item) => {
    if (!hasMenuChildren(item)) return;
    const key = menuItemKey(sectionId, item, parentKey);
    callback(key, item);
    forEachMenuGroup(item.children, sectionId, callback, key);
  });
}

function sectionHasActiveRoute(section: MenuSection, pathname: string, search: string): boolean {
  return flattenMenuLeaves(section.items).some((leaf) =>
    isPathActive(pathname, search, leaf.path)
  );
}

function findActiveSectionId(
  sections: MenuSection[],
  pathname: string,
  search: string
): string | null {
  for (const section of sections) {
    if (sectionHasActiveRoute(section, pathname, search)) return section.id;
  }
  return null;
}

function buildExpandedMenuItems(
  sections: MenuSection[],
  pathname: string,
  search: string
): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  sections.forEach((section) => {
    forEachMenuGroup(section.items, section.id, (key, item) => {
      if (isMenuGroupActive(item, pathname, search)) {
        next[key] = true;
      }
    });
  });
  return next;
}

function buildExpandedSections(
  sections: MenuSection[],
  activeSectionId: string | null
): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  sections.forEach((s) => {
    next[s.id] = s.id === activeSectionId;
  });
  return next;
}

export interface SidebarProps {
  collapsed: boolean;
  isMobile: boolean;
  onToggleCollapse: () => void;
  onNavigate?: () => void;
}

export const Sidebar = ({ collapsed, isMobile, onToggleCollapse, onNavigate }: SidebarProps) => {
  /** Desktop icon rail only — mobile drawer always shows full labels + submenus */
  const isNarrow = !isMobile && collapsed;
  const showLabels = !isNarrow;
  const location = useLocation();
  const { user } = useSelector((state: RootState) => state.auth);
  const sidebarRef = useRef<HTMLElement>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [expandedMenuItems, setExpandedMenuItems] = useState<Record<string, boolean>>({});
  const [flyoutSectionId, setFlyoutSectionId] = useState<string | null>(null);

  const rawEntity = (user?.entityType ?? (user as { entity_type?: string })?.entity_type ?? '') as string;

  const hasRoutePermission = useCallback(
    (path: string): boolean => {
      const permission = ROUTE_PERMISSIONS[path];
      if (!permission) return true;
      if (!user?.roles) return false;

      const userPermissions = new Set<string>();
      user.roles.forEach((role) => {
        role.permissions?.forEach((perm) => userPermissions.add(perm.name));
      });

      if (Array.isArray(permission)) {
        return permission.some((perm) => userPermissions.has(perm));
      }
      return userPermissions.has(permission);
    },
    [user]
  );

  const filterMenuItem = useCallback(
    (item: MenuItem): MenuItem | null => {
      if (item.showForEntities != null && !menuEntityMatches(item.showForEntities, rawEntity)) {
        return null;
      }
      if (hasMenuChildren(item)) {
        const children = item.children
          .map((child) => filterMenuItem(child))
          .filter((child): child is MenuItem => child != null);
        if (children.length === 0) return null;
        return { ...item, children };
      }
      if (isRoute(item)) {
        if (!item.path || !hasRoutePermission(item.path)) return null;
        return item;
      }
      if (isLink(item)) return item;
      return null;
    },
    [hasRoutePermission, rawEntity]
  );

  const filteredMenuConfig = useMemo(() => {
    return MENU_CONFIG.map((section) => {
      const filteredItems = section.items
        .map((item) => filterMenuItem(item))
        .filter((item): item is MenuItem => item != null);
      if (filteredItems.length === 0) return null;
      return { ...section, items: filteredItems };
    }).filter((section): section is MenuSection => section !== null);
  }, [filterMenuItem]);

  /** Expand only the section and submenu groups that match the current route */
  useEffect(() => {
    const { pathname, search } = location;
    const activeSectionId = findActiveSectionId(filteredMenuConfig, pathname, search);
    setExpandedSections(buildExpandedSections(filteredMenuConfig, activeSectionId));
    setExpandedMenuItems(buildExpandedMenuItems(filteredMenuConfig, pathname, search));
  }, [location.pathname, location.search, filteredMenuConfig]);

  useEffect(() => {
    if (!isNarrow) setFlyoutSectionId(null);
  }, [isNarrow]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!sidebarRef.current?.contains(e.target as Node)) {
        setFlyoutSectionId(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const toggleSection = (sectionId: string) => {
    if (isNarrow) {
      setFlyoutSectionId((id) => (id === sectionId ? null : sectionId));
      return;
    }
    setExpandedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const toggleMenuItem = (key: string) => {
    setExpandedMenuItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleNavClick = () => {
    setFlyoutSectionId(null);
    onNavigate?.();
  };

  const renderSidebarLabel = (label: string, className = 'pl-sidebar__link-label') =>
    showLabels ? <TruncatedTooltipLabel text={label} className={className} /> : null;

  const renderNavLink = (
    path: string,
    label: string,
    icon: string,
    level: 'section' | 'nested' = 'section'
  ) => {
    const active = isPathActive(location.pathname, location.search, path);
    return (
      <Link
        key={path}
        to={path}
        className={cn(
          'pl-sidebar__link',
          active && 'pl-sidebar__link--active',
          level === 'section' && 'pl-sidebar__link--section-item',
          level === 'nested' && 'pl-sidebar__link--nested'
        )}
        title={isNarrow ? label : undefined}
        onClick={handleNavClick}
      >
        <i className={cn('ti', icon, 'pl-sidebar__link-icon')} aria-hidden />
        {renderSidebarLabel(label)}
      </Link>
    );
  };

  const renderMenuItem = (item: MenuItem, sectionId: string, depth = 0, parentKey = '') => {
    if (hasMenuChildren(item)) {
      const itemKey = menuItemKey(sectionId, item, parentKey);
      const isOpen = expandedMenuItems[itemKey] ?? false;
      const groupActive = isMenuGroupActive(item, location.pathname, location.search);
      const groupIcon = item.icon ?? 'ti-folder';

      return (
        <li key={itemKey} className="pl-sidebar__menu-group">
          <button
            type="button"
            className={cn(
              'pl-sidebar__section-btn pl-sidebar__menu-group-btn',
              depth === 0 && 'pl-sidebar__menu-group-btn--section-level',
              depth > 0 && 'pl-sidebar__menu-group-btn--nested',
              (isOpen || groupActive) && 'pl-sidebar__section-btn--open',
              groupActive && 'pl-sidebar__link--active'
            )}
            onClick={() => toggleMenuItem(itemKey)}
            aria-expanded={isOpen}
            title={isNarrow ? item.label : undefined}
          >
            <i className={cn('ti', groupIcon, 'pl-sidebar__link-icon')} aria-hidden />
            {showLabels && (
              <>
                {renderSidebarLabel(item.label)}
                <i
                  className={cn(
                    'ti pl-sidebar__chevron',
                    isOpen ? 'ti-chevron-down' : 'ti-chevron-right'
                  )}
                  aria-hidden
                />
              </>
            )}
          </button>
          {isOpen && showLabels && (
            <ul
              className={cn(
                'pl-sidebar__nested-list',
                depth > 0 && 'pl-sidebar__nested-list--deep'
              )}
            >
              {item.children.map((child, childIndex) => (
                <Fragment key={`${itemKey}-${childIndex}`}>
                  {renderMenuItem(child, sectionId, depth + 1, itemKey)}
                </Fragment>
              ))}
            </ul>
          )}
        </li>
      );
    }

    if (isRoute(item) && item.path) {
      const icon = item.icon ?? getItemIcon(item.path);
      return (
        <li key={item.path}>
          {renderNavLink(
            item.path,
            item.label,
            icon,
            depth > 0 ? 'nested' : 'section'
          )}
        </li>
      );
    }

    if (isLink(item)) {
      return (
        <li key={`${sectionId}-${item.label}`}>
          <a href={item.href} className="pl-sidebar__link" title={isNarrow ? item.label : undefined}>
            <i className="ti ti-link pl-sidebar__link-icon" aria-hidden />
            {renderSidebarLabel(item.label)}
          </a>
        </li>
      );
    }

    return null;
  };

  const renderFlyoutItems = (section: MenuSection) =>
    flattenMenuLeaves(section.items).map((child, childIndex) => {
      const active = isPathActive(location.pathname, location.search, child.path);
      return (
        <li key={`flyout-${section.id}-${childIndex}`} role="none">
          <Link
            to={child.path}
            className={cn('pl-sidebar__flyout-link', active && 'pl-sidebar__flyout-link--active')}
            role="menuitem"
            onClick={handleNavClick}
          >
            {child.label}
          </Link>
        </li>
      );
    });

  return (
    <aside
      ref={sidebarRef}
      className={cn('pl-sidebar', isNarrow && 'pl-sidebar--collapsed', isMobile && 'pl-sidebar--drawer')}
      aria-label="Main navigation"
    >
      {!isMobile && (
        <button
          type="button"
          className="pl-sidebar__edge-toggle"
          onClick={onToggleCollapse}
          aria-label={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isNarrow ? 'Expand menu' : 'Collapse menu'}
        >
          <span className="pl-sidebar__edge-toggle-icon" aria-hidden>
            {isNarrow ? '›' : '‹'}
          </span>
        </button>
      )}

      <header className="pl-sidebar__brand">
        <Link to={ROUTES.DASHBOARD} className="pl-sidebar__brand-link" title="Dashboard" onClick={handleNavClick}>
          <img src="/logo.svg" width={36} height={36} alt="" className="pl-sidebar__logo" />
          {showLabels && (
            <TruncatedTooltipLabel
              text="Publication & Magazine"
              className="pl-sidebar__brand-text"
            />
          )}
        </Link>
      </header>

      <div className="pl-sidebar__nav pl-scroll-hide" role="navigation" aria-label="Sidebar menu">
        <ul className="pl-sidebar__list">
          <li>
            {renderNavLink(ROUTES.DASHBOARD, 'Dashboard', 'ti-dashboard')}
          </li>

          {filteredMenuConfig.map((section) => {
            const isOpen = isNarrow ? flyoutSectionId === section.id : expandedSections[section.id];
            const sectionActive = sectionHasActiveRoute(
              section,
              location.pathname,
              location.search
            );
            const sectionIcon = SECTION_ICONS[section.id] ?? 'ti-menu-2';

            return (
              <li key={section.id} className="pl-sidebar__section">
                <button
                  type="button"
                  className={cn(
                    'pl-sidebar__section-btn',
                    isOpen && 'pl-sidebar__section-btn--open',
                    sectionActive && 'pl-sidebar__link--active'
                  )}
                  onClick={() => toggleSection(section.id)}
                  title={isNarrow ? section.label : undefined}
                  aria-expanded={isOpen}
                >
                  <i className={cn('ti', sectionIcon, 'pl-sidebar__link-icon')} aria-hidden />
                  {showLabels && (
                    <>
                      {renderSidebarLabel(section.label)}
                      <i
                        className={cn(
                          'ti pl-sidebar__chevron',
                          isOpen ? 'ti-chevron-down' : 'ti-chevron-right'
                        )}
                        aria-hidden
                      />
                    </>
                  )}
                </button>

                {isOpen && showLabels && (
                  <ul className="pl-sidebar__sublist">
                    {section.items.map((item) => renderMenuItem(item, section.id))}
                  </ul>
                )}

                {isOpen && isNarrow && (
                  <ul className="pl-sidebar__flyout" role="menu">
                    <li className="pl-sidebar__flyout-title">{section.label}</li>
                    {renderFlyoutItems(section)}
                  </ul>
                )}
              </li>
            );
          })}

          {TOP_LEVEL_MENU_LINKS.map((item) => {
            const filtered = filterMenuItem(item);
            if (!filtered || !isRoute(filtered) || !filtered.path) return null;
            return (
              <li key={filtered.path}>
                {renderNavLink(
                  filtered.path,
                  filtered.label,
                  filtered.icon ?? getItemIcon(filtered.path)
                )}
              </li>
            );
          })}
        </ul>
      </div>

    </aside>
  );
};
