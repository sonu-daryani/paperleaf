import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/paths';
import { Button } from '../components/atoms/Button';

export const NotFoundPage = () => {
  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="mb-6">
          <h1 className="text-9xl font-bold text-gray-300 mb-4">404</h1>
          <h2 className="text-3xl font-semibold text-gray-800 mb-2">Page Not Found</h2>
          <p className="text-gray-500 text-lg mb-8 max-w-md">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
        
        <div className="flex gap-4">
          <Link to={ROUTES.DASHBOARD}>
            <Button color="primary" variant="primary">
              <i className="ti ti-home mr-2"></i>
              Go to Dashboard
            </Button>
          </Link>
          <Button 
            color="secondary" 
            variant="outlined"
            onClick={() => window.history.back()}
          >
            <i className="ti ti-arrow-left mr-2"></i>
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};
