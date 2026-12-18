import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '../utils/paths';
import { Button } from '../components/atoms/Button';

type ModuleConfig = {
  title: string;
  description: string;
  icon: string;
  features: string[];
};

const MODULE_CONFIG: Record<string, ModuleConfig> = {
  magazines: {
    title: 'Magazines',
    description: 'Magazine subscriptions, distribution, and subscriber management.',
    icon: 'ti-news',
    features: [
      'Subscription catalog and plans',
      'Distribution tracking',
      'Subscriber records',
    ],
  },
  'bulk-subscription': {
    title: 'Bulk Subscription',
    description: 'Bulk orders, renewals, and fulfillment for institutional subscribers.',
    icon: 'ti-packages',
    features: [
      'Bulk order processing',
      'Renewal workflows',
      'Shipment and delivery status',
    ],
  },
};

const DEFAULT_CONFIG: ModuleConfig = {
  title: 'This module',
  description: 'This area is being prepared for your team.',
  icon: 'ti-clock-hour-4',
  features: ['New workflows', 'Reporting', 'Integrated with Publications'],
};

export const AvailableSoonPage = () => {
  const navigate = useNavigate();
  const { module } = useParams<{ module: string }>();
  const config = (module && MODULE_CONFIG[module]) || DEFAULT_CONFIG;

  return (
    <section className="auth-shell auth-shell--soon">
      <div className="pl-soon-page auth-slide-up">
        <header className="pl-soon-header">
          <img
            src="/logo.svg"
            width={64}
            height={64}
            alt="Paperleaf"
            className="pl-soon-header__logo"
          />
          <p className="pl-soon-header__brand">Publication &amp; Magazine</p>
        </header>

        <article className="pl-soon-card">
          <div className="pl-soon-card__decor" aria-hidden>
            <span className="pl-soon-card__orb pl-soon-card__orb--lg" />
            <span className="pl-soon-card__orb pl-soon-card__orb--sm" />
          </div>

          <header className="pl-soon-card__hero">
            <div className="pl-soon-card__icon" aria-hidden>
              <i className={`ti ${config.icon}`} />
            </div>
            <span className="pl-soon-badge">Coming soon</span>
            <h1 className="pl-soon-card__title">{config.title}</h1>
            <p className="pl-soon-card__lead">{config.description}</p>
          </header>

          <ul className="pl-soon-features">
            {config.features.map((feature) => (
              <li key={feature}>
                <i className="ti ti-circle-check" aria-hidden />
                {feature}
              </li>
            ))}
          </ul>

          <p className="pl-soon-card__hint">
            Use <strong>Publications</strong> for requisitions, stock, and payments in the meantime.
          </p>

          <footer className="pl-soon-actions">
            <Button
              type="button"
              variant="outline-primary"
              className="pl-btn"
              onClick={() => navigate(ROUTES.SELECTION)}
            >
              <i className="ti ti-arrow-left me-2" aria-hidden />
              Change module
            </Button>
            <Button
              type="button"
              color="primary"
              variant="contained"
              className="pl-btn"
              onClick={() => navigate(ROUTES.DASHBOARD)}
            >
              Open Publications
              <i className="ti ti-arrow-right ms-2" aria-hidden />
            </Button>
          </footer>
        </article>
      </div>
    </section>
  );
};
