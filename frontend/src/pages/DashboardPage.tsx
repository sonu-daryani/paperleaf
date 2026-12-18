import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BackdropLoader } from '../components/atoms/BackdropLoader';
import { Alert } from '../components/molecules/Alert';
import { PageContainer, PageHeader, ContentCard } from '../components/page-layout';
import { authApi } from '../services/authApi';
import type { UserResponse } from '../services/authApi';
import { getUserBranchIds, getUserSubcentreIds, isHqUserProfile } from '../utils/userEntity';
import type { RootState } from '../app/store';
import { getRequisitions, REQUISITION_STATUS } from '../services/requisitionsApi';
import { getPaymentLedgerEntries } from '../services/paymentLedgerApi';
import { directoryApi } from '../services/directoryApi';
import { cn } from '../utils/cn';

type DashboardStats = {
  requisitionsTotal: number;
  requisitionsPending: number;
  requisitionsFulfilled: number;
  paymentsTotal: number;
  paymentsPending: number;
  branchesTotal: number;
  subcentresTotal: number;
};

const EMPTY_STATS: DashboardStats = {
  requisitionsTotal: 0,
  requisitionsPending: 0,
  requisitionsFulfilled: 0,
  paymentsTotal: 0,
  paymentsPending: 0,
  branchesTotal: 0,
  subcentresTotal: 0,
};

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

type StatCardConfig = {
  label: string;
  value: number;
  icon: string;
  accent: 'primary' | 'warning' | 'success' | 'info' | 'danger' | 'indigo' | 'cyan';
  route: string;
};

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
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [statsLoading, setStatsLoading] = useState(true);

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

  useEffect(() => {
    let isCancelled = false;

    const totalFromPaginated = <T extends { total?: number }>(
      result: PromiseSettledResult<T>
    ): number => {
      if (result.status !== 'fulfilled') return 0;
      return result.value.total ?? 0;
    };

    const loadStats = async () => {
      setStatsLoading(true);
      try {
        const who = user ?? userFromStore;
        const userSnapshot = who ?? (await authApi.getCurrentUser().catch(() => null));

        const settled = await Promise.allSettled([
          getRequisitions({ page: 1, limit: 1 }),
          getRequisitions({ status: REQUISITION_STATUS.PENDING_ACK_REQUEST_TO, page: 1, limit: 1 }),
          getRequisitions({ status: REQUISITION_STATUS.PENDING_ACK_RECEIVE, page: 1, limit: 1 }),
          getRequisitions({ status: REQUISITION_STATUS.COMPLETED, page: 1, limit: 1 }),
          getPaymentLedgerEntries({ page: 1, limit: 1 }),
          getPaymentLedgerEntries({ status: 'pending_ack', page: 1, limit: 1 }),
          directoryApi.getBranches(1, 1),
          directoryApi.getSubCentres(1, 1),
        ]);

        let branchesTotal = 0;
        if (settled[6].status === 'fulfilled') {
          const branchesRes = settled[6].value;
          branchesTotal = Array.isArray(branchesRes) ? branchesRes.length : branchesRes.total ?? 0;
        }
        let subcentresTotal = 0;
        if (settled[7].status === 'fulfilled') {
          const subcentresRes = settled[7].value;
          subcentresTotal = Array.isArray(subcentresRes)
            ? subcentresRes.length
            : subcentresRes.total ?? 0;
        }

        if (userSnapshot && !isHqUserProfile(userSnapshot)) {
          branchesTotal = getUserBranchIds(userSnapshot).length;
          subcentresTotal = getUserSubcentreIds(userSnapshot).length;
        }

        if (!isCancelled) {
          setStats({
            requisitionsTotal: totalFromPaginated(settled[0]),
            requisitionsPending: totalFromPaginated(settled[1]) + totalFromPaginated(settled[2]),
            requisitionsFulfilled: totalFromPaginated(settled[3]),
            paymentsTotal: totalFromPaginated(settled[4]),
            paymentsPending: totalFromPaginated(settled[5]),
            branchesTotal,
            subcentresTotal,
          });
        }
      } catch (statsErr) {
        console.error('Failed to load dashboard stats:', statsErr);
      } finally {
        if (!isCancelled) setStatsLoading(false);
      }
    };

    loadStats();
    return () => {
      isCancelled = true;
    };
  }, [user, userFromStore]);

  const entityUser = user ?? userFromStore;
  const hqAnalyticsProfile = entityUser ? isHqUserProfile(entityUser) : true;
  const displayName = getDisplayName(entityUser);

  const statCards: StatCardConfig[] = [
    {
      label: 'Total requisitions',
      value: stats.requisitionsTotal,
      icon: 'ti-file-text',
      accent: 'primary',
      route: '/listings',
    },
    {
      label: 'Pending requisitions',
      value: stats.requisitionsPending,
      icon: 'ti-hourglass',
      accent: 'warning',
      route: '/listings',
    },
    {
      label: 'Fulfilled requisitions',
      value: stats.requisitionsFulfilled,
      icon: 'ti-circle-check',
      accent: 'success',
      route: `/listings?status=${REQUISITION_STATUS.COMPLETED}`,
    },
    {
      label: 'Total payments',
      value: stats.paymentsTotal,
      icon: 'ti-cash',
      accent: 'info',
      route: '/payment-ledger',
    },
    {
      label: 'Pending payments',
      value: stats.paymentsPending,
      icon: 'ti-clock-hour-4',
      accent: 'danger',
      route: '/payment-ledger?status=pending_ack',
    },
    {
      label: hqAnalyticsProfile ? 'Total branches' : 'Your branches',
      value: stats.branchesTotal,
      icon: 'ti-building-store',
      accent: 'indigo',
      route: '/directory?tab=branches',
    },
    {
      label: hqAnalyticsProfile ? 'Total subcentres' : 'Your subcentres',
      value: stats.subcentresTotal,
      icon: 'ti-building',
      accent: 'cyan',
      route: '/directory?tab=subcentres',
    },
  ];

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
  const backdropOpen = loading || statsLoading;

  return (
    <PageContainer className={cn('pl-dashboard', 'pl-backdrop-host')}>
      <BackdropLoader
        open={backdropOpen}
        message={loading ? 'Loading dashboard…' : 'Loading analytics…'}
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

      <section className="pl-dashboard__section">
        <PageHeader title="Analytics" subtitle="Live operational summary" />
        <div className="pl-dashboard-stat-grid">
          {statCards.map((card) => (
            <button
              key={card.label}
              type="button"
              className={cn('pl-dashboard-stat', `pl-dashboard-stat--${card.accent}`)}
              onClick={() => navigate(card.route)}
              title={`Open ${card.label}`}
            >
              <span className={cn('pl-dashboard-stat__icon', `pl-dashboard-stat__icon--${card.accent}`)}>
                <i className={cn('ti', card.icon)} aria-hidden />
              </span>
              <span className="pl-dashboard-stat__meta">
                <span className="pl-dashboard-stat__label">{card.label}</span>
                <span className="pl-dashboard-stat__value">
                  {statsLoading ? '—' : card.value.toLocaleString('en-IN')}
                </span>
              </span>
              <i className="ti ti-chevron-right pl-dashboard-stat__chevron" aria-hidden />
            </button>
          ))}
        </div>
      </section>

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
