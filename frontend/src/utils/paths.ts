/**
 * Application Routes and Menu Configuration
 * Centralized configuration for all routes and navigation menu items.
 * Route permissions use backend API permission names (resource:action).
 */

import {
  COUNTRY_PERMISSIONS,
  STATE_PERMISSIONS,
  DISTRICT_PERMISSIONS,
  POSTALCODE_PERMISSIONS,
  ZONE_PERMISSIONS,
  SUBCENTRE_PERMISSIONS,
  BRANCH_PERMISSIONS,
  VENDOR_PERMISSIONS,
  CATEGORY_PERMISSIONS,
  PRODUCT_PERMISSIONS,
  USER_PERMISSIONS,
  ROLE_PERMISSIONS,
  PERMISSION_PERMISSIONS,
  REQUISITION_PERMISSIONS,
  PAYMENT_LEDGER_PERMISSIONS,
  STOCK_RETURN_PERMISSIONS,
} from './permissions';
import {
  DIRECTORY_TABS,
  DIRECTORY_ENTITY_TABS,
  LOCATION_TABS,
  type DirectoryTabId,
} from './directoryTabs';
import { USER_MANAGEMENT_TABS, type UserManagementTabId } from './userManagementTabs';

/** When set, menu item is shown only for these entity types (branch, subcentre, hq). Omit = show for all. */
export type EntityType = 'branch' | 'subcentre' | 'hq';

/** Menu visibility: users with both branch and subcentre assignments see items allowed for branch OR subcentre (not HQ-only entries). */
export function menuEntityMatches(showForEntities: EntityType[] | undefined, rawEntity: string): boolean {
  if (!showForEntities?.length) return true;
  const e = (rawEntity || '').toLowerCase();
  if (e === 'multi') {
    return showForEntities.some((t) => t === 'branch' || t === 'subcentre');
  }
  const normalized: EntityType = ['branch', 'subcentre', 'hq'].includes(e) ? (e as EntityType) : 'hq';
  return showForEntities.includes(normalized);
}

export interface MenuItem {
  label: string;
  path?: string;
  href?: string;
  icon?: string;
  children?: MenuItem[];
  /** Show only for these entity types. If omitted, show for all. */
  showForEntities?: EntityType[];
}

export interface MenuSection {
  id: string;
  label: string;
  items: MenuItem[];
  /** Section is shown only when user has at least one of these permissions. Omit = show when any item is visible. */
  requiredPermissions?: string | string[];
}

/**
 * Application Routes
 */
export const ROUTES = {
  SELECTION: '/selection',
  AVAILABLE_SOON_MAGAZINES: '/available-soon/magazines',
  AVAILABLE_SOON_BULK_SUBSCRIPTION: '/available-soon/bulk-subscription',
  DASHBOARD: '/dashboard',
  CATEGORIES: '/categories',
  PRODUCTS: '/products',
  CART: '/cart',
  CREATE_REQUISITION: '/create-requisition',
  SUMMARY: '/summary',
  LISTINGS: '/listings',
  /** Requisition list filtered: Subcentre → HQ */
  LISTINGS_SC_HQ: '/listings?flow=sc_hq',
  /** Requisition list filtered: Branch → Subcentre */
  LISTINGS_BRANCH_SC: '/listings?flow=branch_sc',
  /** Requisition list filtered: Vendor → HQ (HQ procures from vendor) */
  LISTINGS_HQ_VENDOR: '/listings?flow=hq_vendor',
  DETAILS: (id: string | number) => `/details/${id}`,
  SIGN_IN: '/',
  USER_MANAGEMENT: '/user-management',
  PROFILE: '/profile',
  CHANGE_PASSWORD: '/change-password',
  SUPPORT: '/support',
  LOCATIONS: '/locations',
  POSTAL_DATA: '/postal-data',
  DIRECTORY: '/directory',
  BRANCHES: '/branches',
  VENDORS: '/vendors',
  PAYMENT_LEDGER: '/payment-ledger',
  PUBLICATION_PAYMENTS_SC_HQ: '/publication-payments-sc-hq',
  PUBLICATION_PAYMENTS_BR_SC: '/publication-payments-br-sc',
  STOCK_IN: '/stock-in',
  STOCK_RETURN: '/stock-return',
  /** Stock return list filtered: Branch → Subcentre */
  STOCK_RETURN_BR_SC: '/stock-return?flow=br_sc',
  /** Stock return list filtered: Subcentre → HQ */
  STOCK_RETURN_SC_HQ: '/stock-return?flow=sc_hq',
  STOCK_SUMMARY: '/stock-summary',
  PAYMENT_SUMMARY: '/payment-summary',
  NOT_FOUND: '/404',
  ACCESS_DENIED: '/access-denied',
} as const;

const DIRECTORY_TAB_PERMISSIONS: Record<DirectoryTabId, string> = {
  countries: COUNTRY_PERMISSIONS.READ,
  states: STATE_PERMISSIONS.READ,
  zones: ZONE_PERMISSIONS.READ,
  subcentres: SUBCENTRE_PERMISSIONS.READ,
  branches: BRANCH_PERMISSIONS.READ,
  districts: DISTRICT_PERMISSIONS.READ,
  postalcodes: POSTALCODE_PERMISSIONS.READ,
};

function directoryTabMenuItem(tab: (typeof DIRECTORY_TABS)[number]): MenuItem {
  return {
    label: tab.id === 'subcentres' ? 'Sub Centre' : tab.label,
    path: `${ROUTES.DIRECTORY}?tab=${tab.id}`,
    showForEntities: ['hq'] as EntityType[],
  };
}

const LOCATION_MENU_CHILDREN: MenuItem[] = LOCATION_TABS.map(directoryTabMenuItem);

const DIRECTORY_ENTITY_MENU_CHILDREN: MenuItem[] = DIRECTORY_ENTITY_TABS.map(directoryTabMenuItem);

const DIRECTORY_TAB_ROUTE_PERMISSIONS = Object.fromEntries(
  DIRECTORY_TABS.map((tab) => [`${ROUTES.DIRECTORY}?tab=${tab.id}`, DIRECTORY_TAB_PERMISSIONS[tab.id]])
) as Record<string, string>;

const USER_MANAGEMENT_TAB_PERMISSIONS: Record<UserManagementTabId, string> = {
  users: USER_PERMISSIONS.READ,
  roles: ROLE_PERMISSIONS.READ,
  permissions: PERMISSION_PERMISSIONS.READ,
};

const USER_MANAGEMENT_MENU_CHILDREN: MenuItem[] = USER_MANAGEMENT_TABS.map((tab) => ({
  label: tab.label,
  path: `${ROUTES.USER_MANAGEMENT}?tab=${tab.id}`,
  showForEntities: ['hq'] as EntityType[],
}));

const USER_MANAGEMENT_TAB_ROUTE_PERMISSIONS = Object.fromEntries(
  USER_MANAGEMENT_TABS.map((tab) => [
    `${ROUTES.USER_MANAGEMENT}?tab=${tab.id}`,
    USER_MANAGEMENT_TAB_PERMISSIONS[tab.id],
  ])
) as Record<string, string>;

/**
 * Menu Configuration
 * Defines the structure of the sidebar navigation menu
 */
export const MENU_CONFIG: MenuSection[] = [
  {
    id: 'masters',
    label: 'Masters',
    items: [
      {
        label: 'Location',
        icon: 'ti-map-pin',
        showForEntities: ['hq'],
        children: LOCATION_MENU_CHILDREN,
      },
      {
        label: 'Directory',
        icon: 'ti-sitemap',
        showForEntities: ['hq'],
        children: DIRECTORY_ENTITY_MENU_CHILDREN,
      },
    ],
  },
  {
    id: 'user-management',
    label: 'User Management',
    items: USER_MANAGEMENT_MENU_CHILDREN,
  },
  {
    id: 'collections',
    label: 'Collections',
    items: [
      { label: 'Categories', path: ROUTES.CATEGORIES, icon: 'ti-category' },
      { label: 'Products', path: ROUTES.PRODUCTS, icon: 'ti-package' },
      {
        label: 'Vendors',
        icon: 'ti-building-store',
        showForEntities: ['hq'],
        children: [{ label: 'List', path: ROUTES.VENDORS, showForEntities: ['hq'] as EntityType[] }],
      },
    ],
  },
  {
    id: 'transactions',
    label: 'Transactions',
    items: [
      { label: 'Stock In', path: ROUTES.STOCK_IN },
      { label: 'Requisitions', path: ROUTES.LISTINGS, showForEntities: ['branch'] },
      { label: 'Requisition Subcentre - HQ', path: ROUTES.LISTINGS_SC_HQ, showForEntities: ['subcentre', 'hq'] },
      { label: 'Requisition Branch - Subcentre', path: ROUTES.LISTINGS_BRANCH_SC, showForEntities: ['branch', 'subcentre', 'hq'] },
      { label: 'Requisition HQ - Vendor', path: ROUTES.LISTINGS_HQ_VENDOR, showForEntities: ['hq'] },
      { label: 'Payment Ledger', path: ROUTES.PAYMENT_LEDGER, showForEntities: ['hq'] },
      { label: 'Stock Return (BR - SC)', path: ROUTES.STOCK_RETURN_BR_SC },
      { label: 'Stock Return (SC - HQ)', path: ROUTES.STOCK_RETURN_SC_HQ },
      { label: 'Publication Payments (SC - HQ)', path: ROUTES.PUBLICATION_PAYMENTS_SC_HQ, showForEntities: ['subcentre', 'hq'] },
      { label: 'Publication Payments (BR - SC)', path: ROUTES.PUBLICATION_PAYMENTS_BR_SC, showForEntities: ['branch', 'subcentre', 'hq'] },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    items: [
      { label: 'Stock Summary', path: ROUTES.STOCK_SUMMARY, showForEntities: ['branch', 'subcentre', 'hq'] },
      { label: 'Payment Summary', path: ROUTES.PAYMENT_SUMMARY, showForEntities: ['branch', 'subcentre', 'hq'] },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      { label: 'Profile', path: ROUTES.PROFILE, icon: 'ti-user' },
      { label: 'Change Password', path: ROUTES.CHANGE_PASSWORD, icon: 'ti-lock' },
      { label: 'Switch Module', path: ROUTES.SELECTION, icon: 'ti-layout-grid' },
    ],
  },
];

/** Top-level sidebar links (no submenu) — e.g. Support opens a single page. */
export const TOP_LEVEL_MENU_LINKS: MenuItem[] = [
  { label: 'Support', path: ROUTES.SUPPORT, icon: 'ti-lifebuoy' },
];

/**
 * Helper function to get menu section by ID
 */
export const getMenuSection = (id: string): MenuSection | undefined => {
  return MENU_CONFIG.find((section) => section.id === id);
};

/**
 * Helper function to check if a route exists
 */
export const isRoute = (item: MenuItem): item is MenuItem & { path: string } => {
  return 'path' in item && item.path !== undefined;
};

/**
 * Helper function to check if an item is a link (href)
 */
export const isLink = (item: MenuItem): item is MenuItem & { href: string } => {
  return 'href' in item && item.href !== undefined;
};

/**
 * Route to Permission Mapping
 * Uses backend API permission names (resource:action). Must match backend guards.
 * For routes that require any of multiple permissions, use an array.
 */
export const ROUTE_PERMISSIONS: Record<string, string | string[]> = {
  [ROUTES.LOCATIONS]: [COUNTRY_PERMISSIONS.READ, STATE_PERMISSIONS.READ, DISTRICT_PERMISSIONS.READ],
  [ROUTES.POSTAL_DATA]: POSTALCODE_PERMISSIONS.READ,
  [ROUTES.DIRECTORY]: [
    COUNTRY_PERMISSIONS.READ,
    STATE_PERMISSIONS.READ,
    DISTRICT_PERMISSIONS.READ,
    POSTALCODE_PERMISSIONS.READ,
    ZONE_PERMISSIONS.READ,
    SUBCENTRE_PERMISSIONS.READ,
    BRANCH_PERMISSIONS.READ,
  ],
  ...DIRECTORY_TAB_ROUTE_PERMISSIONS,
  [ROUTES.BRANCHES]: BRANCH_PERMISSIONS.READ,
  [ROUTES.VENDORS]: [VENDOR_PERMISSIONS.READ, VENDOR_PERMISSIONS.WRITE, VENDOR_PERMISSIONS.DELETE],
  [ROUTES.CATEGORIES]: CATEGORY_PERMISSIONS.READ,
  [ROUTES.PRODUCTS]: PRODUCT_PERMISSIONS.READ,
  [ROUTES.USER_MANAGEMENT]: [USER_PERMISSIONS.READ, ROLE_PERMISSIONS.READ, PERMISSION_PERMISSIONS.READ],
  ...USER_MANAGEMENT_TAB_ROUTE_PERMISSIONS,
  [ROUTES.LISTINGS]: [REQUISITION_PERMISSIONS.READ, REQUISITION_PERMISSIONS.WRITE, REQUISITION_PERMISSIONS.CREATE],
  [ROUTES.LISTINGS_SC_HQ]: [REQUISITION_PERMISSIONS.READ, REQUISITION_PERMISSIONS.WRITE, REQUISITION_PERMISSIONS.CREATE],
  [ROUTES.LISTINGS_BRANCH_SC]: [REQUISITION_PERMISSIONS.READ, REQUISITION_PERMISSIONS.WRITE, REQUISITION_PERMISSIONS.CREATE],
  [ROUTES.LISTINGS_HQ_VENDOR]: [REQUISITION_PERMISSIONS.READ, REQUISITION_PERMISSIONS.WRITE, REQUISITION_PERMISSIONS.CREATE],
  [ROUTES.CREATE_REQUISITION]: [REQUISITION_PERMISSIONS.CREATE, REQUISITION_PERMISSIONS.WRITE],
  [ROUTES.PAYMENT_LEDGER]: [PAYMENT_LEDGER_PERMISSIONS.READ, PAYMENT_LEDGER_PERMISSIONS.WRITE],
  [ROUTES.PUBLICATION_PAYMENTS_SC_HQ]: [PAYMENT_LEDGER_PERMISSIONS.READ, PAYMENT_LEDGER_PERMISSIONS.WRITE],
  [ROUTES.PUBLICATION_PAYMENTS_BR_SC]: [PAYMENT_LEDGER_PERMISSIONS.READ, PAYMENT_LEDGER_PERMISSIONS.WRITE],
  [ROUTES.STOCK_IN]: REQUISITION_PERMISSIONS.READ,
  [ROUTES.STOCK_RETURN]: [STOCK_RETURN_PERMISSIONS.READ, STOCK_RETURN_PERMISSIONS.WRITE],
  [ROUTES.STOCK_RETURN_BR_SC]: [STOCK_RETURN_PERMISSIONS.READ, STOCK_RETURN_PERMISSIONS.WRITE],
  [ROUTES.STOCK_RETURN_SC_HQ]: [STOCK_RETURN_PERMISSIONS.READ, STOCK_RETURN_PERMISSIONS.WRITE],
  [ROUTES.STOCK_SUMMARY]: STOCK_RETURN_PERMISSIONS.READ,
  [ROUTES.PAYMENT_SUMMARY]: PAYMENT_LEDGER_PERMISSIONS.READ,
} as const;
