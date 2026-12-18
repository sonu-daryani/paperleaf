/**
 * App Routes Component
 * Dynamically renders routes from route configuration
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import { Suspense } from 'react';
import { Layout } from './Layout';
import { PrivateRoute } from './PrivateRoute';
import { RootPage } from './RootPage';
import { ROUTE_CONFIG, NotFoundPage } from '../utils/routes';

/**
 * Loading fallback component
 */
const RouteLoadingFallback = () => (
  <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
    <div className="text-center">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <p className="mt-3">Loading page...</p>
    </div>
  </div>
);

/**
 * App Routes Component
 * Renders all routes from the route configuration map
 */
export const AppRoutes = () => {
  return (
    <Routes>
      {/* Root: login page; redirect to dashboard only when /me returns valid user */}
      <Route path="/" element={<RootPage />} />
      {/* Legacy sign-in URL: redirect to root */}
      <Route path="/sign-in" element={<Navigate to="/" replace />} />

      {/* Render routes from configuration */}
      {ROUTE_CONFIG.map((routeConfig) => {
        const { path, component: Component, requiresAuth, requiresLayout } = routeConfig;
        
        // Wrap component with Suspense for lazy loading
        const WrappedComponent = (
          <Suspense fallback={<RouteLoadingFallback />}>
            <Component />
          </Suspense>
        );
        
        // Apply layout if required
        const ComponentWithLayout = requiresLayout ? (
          <Layout>{WrappedComponent}</Layout>
        ) : (
          WrappedComponent
        );
        
        // Apply authentication if required
        const FinalComponent = requiresAuth ? (
          <PrivateRoute>{ComponentWithLayout}</PrivateRoute>
        ) : (
          ComponentWithLayout
        );
        
        return (
          <Route
            key={path}
            path={path}
            element={FinalComponent}
          />
        );
      })}
      
      {/* Catch all route - show NotFound page */}
      <Route 
        path="*" 
        element={
          <Layout>
            <Suspense fallback={<RouteLoadingFallback />}>
              <NotFoundPage />
            </Suspense>
          </Layout>
        } 
      />
    </Routes>
  );
};
