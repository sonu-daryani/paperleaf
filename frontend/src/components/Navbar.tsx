import { useSelector, useDispatch } from 'react-redux';
import type { RootState, AppDispatch } from '../app/store';
import { logout } from '../features/auth/authSlice';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services/authApi';
import { ROUTES } from '../utils/paths';
import { useSidebar } from '../contexts/SidebarContext';

/**
 * Top bar: logo, user actions. Navigation is in the sidebar / mobile drawer.
 */
export const Navbar = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const { toggle, isMobile } = useSidebar();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      dispatch(logout());
      navigate(ROUTES.SIGN_IN);
    }
  };

  const welcomeText = user?.email ? `Welcome ${user.email.split('@')[0]}!` : 'Welcome User!';

  return (
    <header className="pl-navbar flex justify-between items-center">
      <section className="pl-navbar__start">
        {isMobile && (
          <button
            type="button"
            className="pl-navbar__menu-btn"
            onClick={toggle}
            aria-label="Open navigation menu"
            title="Menu"
          >
            <i className="ti ti-menu-2" aria-hidden />
          </button>
        )}
      </section>

      <section className="pl-navbar__end">
        <button
          type="button"
          className="pl-navbar__icon-btn pl-navbar__icon-btn--primary"
          onClick={() => navigate(ROUTES.PROFILE)}
          title="Account profile"
        >
          <i className="ph-duotone ph-user" aria-hidden />
        </button>
        <span className="pl-navbar__welcome">{welcomeText}</span>
        {isAuthenticated && (
          <button
            type="button"
            className="pl-navbar__icon-btn pl-navbar__icon-btn--danger"
            onClick={handleLogout}
            title="Logout"
          >
            <i className="ti ti-logout" aria-hidden />
          </button>
        )}
      </section>
    </header>
  );
};
