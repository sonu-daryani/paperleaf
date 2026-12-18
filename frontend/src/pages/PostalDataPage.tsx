import { Navigate } from 'react-router-dom';
import { ROUTES } from '../utils/paths';

/** Legacy route — redirects into Directory postal codes tab. */
export const PostalDataPage = () => (
  <Navigate to={`${ROUTES.DIRECTORY}?tab=postalcodes`} replace />
);
