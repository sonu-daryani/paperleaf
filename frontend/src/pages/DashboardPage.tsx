import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BackdropLoader } from '../components/atoms/BackdropLoader';
import { Alert } from '../components/molecules/Alert';
import { PageContainer, PageHeader, ContentCard } from '../components/page-layout';
import { authApi } from '../services/authApi';
import type { UserResponse } from '../services/authApi';
import type { RootState } from '../app/store';
import { cn } from '../utils/cn';
import { AnalyticsSection } from '../components/dashboard/AnalyticsSection';

function getDisplayName(user: UserResponse | null): string {
  if (!user) return '';
  if (user.firstName || user.lastName) {
    return [user.firstName, user.lastName].filter(Boolean).join(' ');
  }
  if (user.email) {
    return user.email.split('@')[0];
  }
  return '';
}

type ActionCardConfig = {
  title: string;
  description: string;
  icon: string;
  route: string;
  accent: 'primary' | 'success' | 'purple';
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { user: userFromStore } = useSelector((state: RootState) => state.auth);
  const [user, setUser] = useState<UserResponse | null>(userFromStore);
  const [loading, setLoading] = useState(!userFromStore);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userFromStore) {
      setUser(userFromStore);
      setLoading(false);
      return;
    }

    const loadUserData = async () => {
      const userData = await authApi.getCurrentUser();
      setUser(userData);
      setError(null);
      setLoading(false);
    };

    loadUserData().catch((err) => {
      setError(err instanceof Error ? err.message : 'Failed to load user data');
      setLoading(false);
    });
  }, [userFromStore]);

  const entityUser = user ?? userFromStore;
  const displayName = getDisplayName(entityUser);

  const actionCards: ActionCardConfig[] = [
    {
      title: 'Categories',
      description: 'Manage and organize product categories',
      icon: 'ti-category',
      route: '/categories',
      accent: 'primary',
    },
    {
      title: 'Products',
      description: 'Browse and manage your product catalog',
      icon: 'ti-package',
      route: '/products',
      accent: 'success',
    },
    {
      title: 'Requisitions',
      description: 'View and manage all requisitions',
      icon: 'ti-file-text',
      route: '/listings',
      accent: 'purple',
    },
  ];

  const isInitialLoad = loading && !entityUser;
  const backdropOpen = loading;

  return (
    <PageContainer className={cn('pl-dashboard', 'pl-backdrop-host')}>
      <BackdropLoader
        open={backdropOpen}
        message="Loading dashboard…"
        minHeight={isInitialLoad ? '16rem' : undefined}
      />
      {!isInitialLoad && (
      <>
      <ContentCard className="pl-dashboard-welcome" bodyClassName="pl-dashboard-welcome__body">
        <div className="pl-dashboard-welcome__decor" aria-hidden>
          <span className="pl-dashboard-welcome__orb pl-dashboard-welcome__orb--xl" />
          <span className="pl-dashboard-welcome__orb pl-dashboard-welcome__orb--lg" />
          <span className="pl-dashboard-welcome__orb pl-dashboard-welcome__orb--sm" />
        </div>
        <div className="pl-dashboard-welcome__content">
          <div className="pl-dashboard-welcome__text">
            <p className="pl-dashboard-welcome__eyebrow">Overview</p>
            <h1 className="pl-dashboard-welcome__title">
              Welcome back{displayName ? `, ${displayName}` : ''}
            </h1>
            <p className="pl-dashboard-welcome__subtitle">
              Publication &amp; Magazine — requisitions, stock, and payments at a glance.
            </p>
            {entityUser?.roles && entityUser.roles.length > 0 && (
              <div className="pl-dashboard-welcome__roles">
                {entityUser.roles.map((role) => (
                  <span key={role.id} className="pl-dashboard-role-chip">
                    <i className="ti ti-shield-check" aria-hidden />
                    {role.name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="pl-dashboard-welcome__visual" aria-hidden>
            <div className="pl-dashboard-welcome__logo-disc">
              <img
                src="/logo.svg"
                width={80}
                height={80}
                alt=""
                className="pl-dashboard-welcome__logo"
              />
            </div>
          </div>
        </div>
      </ContentCard>

      {error && <Alert severity="error" message={error} className="pl-dashboard__alert" />}

      <AnalyticsSection />

      <section className="pl-dashboard__section">
        <PageHeader title="Quick actions" subtitle="Jump to frequently used areas" />
        <div className="pl-dashboard-action-grid">
          {actionCards.map((card) => (
            <button
              key={card.title}
              type="button"
              className={cn('pl-dashboard-action', `pl-dashboard-action--${card.accent}`)}
              onClick={() => navigate(card.route)}
            >
              <span className={cn('pl-dashboard-action__icon', `pl-dashboard-action__icon--${card.accent}`)}>
                <i className={cn('ti', card.icon)} aria-hidden />
              </span>
              <span className="pl-dashboard-action__text">
                <span className="pl-dashboard-action__title">{card.title}</span>
                <span className="pl-dashboard-action__desc">{card.description}</span>
              </span>
              <span className="pl-dashboard-action__link">
                Open
                <i className="ti ti-arrow-right" aria-hidden />
              </span>
            </button>
          ))}
        </div>
      </section>
      </>
      )}
    </PageContainer>
  );
};
