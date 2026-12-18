import { Navigate } from 'react-router-dom';
import { ROUTES } from '../utils/paths';

/** Legacy route — redirects into Directory branches tab. */
export const BranchesPage = () => <Navigate to={`${ROUTES.DIRECTORY}?tab=branches`} replace />;
