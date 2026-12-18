/**
 * Route Configuration
 * Centralized route mapping for code optimization
 */
import { lazy } from 'react';
import { ROUTES } from './paths';

// Lazy load pages for better code splitting
export const LoginPage = lazy(() => 
  import('../features/auth/LoginPage').then(module => ({ default: module.LoginPage }))
);
export const DashboardPage = lazy(() => 
  import('../pages/DashboardPage').then(module => ({ default: module.DashboardPage }))
);
export const CategoriesPage = lazy(() => 
  import('../pages/CategoriesPage').then(module => ({ default: module.CategoriesPage }))
);
export const ProductsPage = lazy(() => 
  import('../pages/ProductsPage').then(module => ({ default: module.ProductsPage }))
);
export const CartPage = lazy(() => 
  import('../pages/CartPage').then(module => ({ default: module.CartPage }))
);
export const CreateRequisitionPage = lazy(() => 
  import('../pages/CreateRequisitionPage').then(module => ({ default: module.CreateRequisitionPage }))
);
export const SummaryPage = lazy(() => 
  import('../pages/SummaryPage').then(module => ({ default: module.SummaryPage }))
);
export const ListingsPage = lazy(() => 
  import('../pages/ListingsPage').then(module => ({ default: module.ListingsPage }))
);
export const DetailsPage = lazy(() => 
  import('../pages/DetailsPage').then(module => ({ default: module.DetailsPage }))
);
export const UserManagementPage = lazy(() => 
  import('../pages/UserManagementPage').then(module => ({ default: module.UserManagementPage }))
);
export const ChangePasswordPage = lazy(() => 
  import('../pages/ChangePasswordPage').then(module => ({ default: module.ChangePasswordPage }))
);
export const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((module) => ({ default: module.ProfilePage }))
);
export const SupportPage = lazy(() =>
  import('../pages/SupportPage').then((module) => ({ default: module.SupportPage }))
);
export const LocationsPage = lazy(() => 
  import('../pages/LocationsPage').then(module => ({ default: module.LocationsPage }))
);
export const PostalDataPage = lazy(() => 
  import('../pages/PostalDataPage').then(module => ({ default: module.PostalDataPage }))
);
export const DirectoryPage = lazy(() => 
  import('../pages/DirectoryPage').then(module => ({ default: module.DirectoryPage }))
);
export const BranchesPage = lazy(() => 
  import('../pages/BranchesPage').then(module => ({ default: module.BranchesPage }))
);
export const VendorsPage = lazy(() => 
  import('../pages/VendorsPage').then(module => ({ default: module.VendorsPage }))
);
export const PaymentLedgerPage = lazy(() => 
  import('../pages/PaymentLedgerPage').then(module => ({ default: module.PaymentLedgerPage }))
);
export const PublicationPaymentsScHqPage = lazy(() => 
  import('../pages/PublicationPaymentsScHqPage').then(module => ({ default: module.PublicationPaymentsScHqPage }))
);
export const PublicationPaymentsBrScPage = lazy(() => 
  import('../pages/PublicationPaymentsBrScPage').then(module => ({ default: module.PublicationPaymentsBrScPage }))
);
export const StockInPage = lazy(() => 
  import('../pages/StockInPage').then(module => ({ default: module.StockInPage }))
);
export const StockReturnPage = lazy(() => 
  import('../pages/StockReturnPage').then(module => ({ default: module.StockReturnPage }))
);
export const StockSummaryPage = lazy(() => 
  import('../pages/StockSummaryPage').then(module => ({ default: module.StockSummaryPage }))
);
export const PaymentSummaryPage = lazy(() => 
  import('../pages/PaymentSummaryPage').then(module => ({ default: module.PaymentSummaryPage }))
);
export const NotFoundPage = lazy(() => 
  import('../pages/NotFoundPage').then(module => ({ default: module.NotFoundPage }))
);
export const AccessDeniedPage = lazy(() => 
  import('../pages/AccessDeniedPage').then(module => ({ default: module.AccessDeniedPage }))
);
export const ModuleSelectionPage = lazy(() =>
  import('../pages/ModuleSelectionPage').then((module) => ({ default: module.ModuleSelectionPage }))
);
export const AvailableSoonPage = lazy(() =>
  import('../pages/AvailableSoonPage').then((module) => ({ default: module.AvailableSoonPage }))
);

export interface RouteConfig {
  path: string;
  component: React.LazyExoticComponent<React.ComponentType<any>>;
  requiresAuth?: boolean;
  requiresLayout?: boolean;
  isDynamic?: boolean; // For routes with parameters like /details/:id
}

/**
 * Route Configuration Map
 * Maps route paths to their components and settings
 */
export const ROUTE_CONFIG: RouteConfig[] = [
  // Root "/" is handled by RootPage in AppRoutes (login; redirect to dashboard only when /me is valid)

  // Post-auth module selection (no app layout)
  {
    path: ROUTES.SELECTION,
    component: ModuleSelectionPage,
    requiresAuth: true,
    requiresLayout: false,
  },
  {
    path: '/available-soon/:module',
    component: AvailableSoonPage,
    requiresAuth: true,
    requiresLayout: false,
    isDynamic: true,
  },

  // Protected routes with layout
  {
    path: ROUTES.DASHBOARD,
    component: DashboardPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.CATEGORIES,
    component: CategoriesPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PRODUCTS,
    component: ProductsPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.CART,
    component: CartPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.CREATE_REQUISITION,
    component: CreateRequisitionPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.SUMMARY,
    component: SummaryPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.LISTINGS,
    component: ListingsPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.USER_MANAGEMENT,
    component: UserManagementPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PROFILE,
    component: ProfilePage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.CHANGE_PASSWORD,
    component: ChangePasswordPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.SUPPORT,
    component: SupportPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.LOCATIONS,
    component: LocationsPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.POSTAL_DATA,
    component: PostalDataPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.DIRECTORY,
    component: DirectoryPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.BRANCHES,
    component: BranchesPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.VENDORS,
    component: VendorsPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PAYMENT_LEDGER,
    component: PaymentLedgerPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PUBLICATION_PAYMENTS_SC_HQ,
    component: PublicationPaymentsScHqPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PUBLICATION_PAYMENTS_BR_SC,
    component: PublicationPaymentsBrScPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.STOCK_IN,
    component: StockInPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.STOCK_RETURN,
    component: StockReturnPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.STOCK_SUMMARY,
    component: StockSummaryPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.PAYMENT_SUMMARY,
    component: PaymentSummaryPage,
    requiresAuth: true,
    requiresLayout: true,
  },

  // Dynamic routes
  {
    path: '/details/:id',
    component: DetailsPage,
    requiresAuth: true,
    requiresLayout: true,
    isDynamic: true,
  },
  
  // Error pages
  {
    path: ROUTES.ACCESS_DENIED,
    component: AccessDeniedPage,
    requiresAuth: true,
    requiresLayout: true,
  },
  {
    path: ROUTES.NOT_FOUND,
    component: NotFoundPage,
    requiresAuth: false,
    requiresLayout: true,
  },
];
