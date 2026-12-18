import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/paths';
import { Button } from '../components/atoms/Button';

export const AccessDeniedPage = () => {
  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="mb-6">
          <div className="mb-6">
            <i className="ti ti-shield-x text-8xl text-red-500"></i>
          </div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Access Denied</h1>
          <p className="text-gray-500 text-lg mb-2">
            You don't have permission to access this resource.
          </p>
          <p className="text-gray-400 text-sm">
            Please contact your administrator if you believe this is an error.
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
