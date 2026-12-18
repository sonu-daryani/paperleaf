import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { PageContainer, PageHeader, ContentCard } from '../components/page-layout';
import { Alert } from '../components/molecules/Alert';
import { authApi, type UserResponse } from '../services/authApi';
import { ROUTES } from '../utils/paths';
import type { RootState } from '../app/store';

function displayName(user: UserResponse | null): string {
  if (!user) return '—';
  const parts = [user.firstName, user.lastName].filter(Boolean);
  if (parts.length) return parts.join(' ');
  return user.email;
}

function entityLabel(user: UserResponse | null): string {
  const t = (user?.entityType ?? '').toLowerCase();
  if (t === 'hq') return 'Headquarters';
  if (t === 'branch') return 'Branch';
  if (t === 'subcentre') return 'Sub-centre';
  if (t === 'multi') return 'Multiple assignments';
  return t || '—';
}

export const ProfilePage = () => {
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [user, setUser] = useState<UserResponse | null>(authUser);
  const [loading, setLoading] = useState(!authUser);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    authApi
      .getCurrentUser()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load profile');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roles = user?.roles?.map((r) => r.name).filter(Boolean) ?? [];

  return (
    <PageContainer width="narrow" className="pl-profile-page">
      <PageHeader title="Profile" subtitle="Your account details" />
      {error && <Alert severity="error" message={error} className="mb-3" />}
      <ContentCard bodyClassName="pl-profile-card__body">
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading…</span>
            </div>
          </div>
        ) : (
          <dl className="pl-profile-dl">
            <div className="pl-profile-dl__item">
              <dt>Name</dt>
              <dd>{displayName(user)}</dd>
            </div>
            <div className="pl-profile-dl__item">
              <dt>Email</dt>
              <dd className="pl-profile-dl__email">{user?.email ?? '—'}</dd>
            </div>
            <div className="pl-profile-dl__item">
              <dt>Entity</dt>
              <dd>{entityLabel(user)}</dd>
            </div>
            <div className="pl-profile-dl__item">
              <dt>Roles</dt>
              <dd>
                {roles.length ? (
                  <ul className="pl-profile-roles list-unstyled mb-0">
                    {roles.map((name) => (
                      <li key={name}>
                        <span className="badge text-bg-primary text-white">{name}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
        )}
        <div className="pl-profile-actions">
          <Link to={ROUTES.CHANGE_PASSWORD} className="btn btn-primary btn-sm">
            Change password
          </Link>
          <Link to={ROUTES.SUPPORT} className="btn btn-outline-secondary btn-sm">
            Contact support
          </Link>
        </div>
      </ContentCard>
    </PageContainer>
  );
};
