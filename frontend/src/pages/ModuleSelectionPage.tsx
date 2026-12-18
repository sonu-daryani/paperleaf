import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../utils/paths';

type ModuleOption = {
  id: string;
  title: string;
  description: string;
  path: string;
  icon: string;
  staggerClass: string;
};

const MODULE_OPTIONS: ModuleOption[] = [
  {
    id: 'publications',
    title: 'Publications',
    description: 'Manage publication requisitions, stock, and payments.',
    path: ROUTES.DASHBOARD,
    icon: 'ti-book',
    staggerClass: 'auth-stagger-1',
  },
  {
    id: 'magazines',
    title: 'Magazines',
    description: 'Magazine subscriptions and distribution.',
    path: ROUTES.AVAILABLE_SOON_MAGAZINES,
    icon: 'ti-news',
    staggerClass: 'auth-stagger-2',
  },
  {
    id: 'bulk-subscription',
    title: 'Bulk Subscription',
    description: 'Bulk subscription orders and tracking.',
    path: ROUTES.AVAILABLE_SOON_BULK_SUBSCRIPTION,
    icon: 'ti-packages',
    staggerClass: 'auth-stagger-3',
  },
];

export const ModuleSelectionPage = () => {
  const navigate = useNavigate();

  return (
    <section className="auth-shell auth-shell--selection">
      <header className="auth-selection-header auth-slide-up">
        <img
          src="/logo.svg"
          width={72}
          height={72}
          alt="Paperleaf"
          className="mx-auto block"
        />
        <h1 className="auth-selection-header__title">Paperleaf</h1>
        <p className="auth-selection-header__subtitle">Publication &amp; Magazine</p>
        <p className="auth-selection-header__hint">Choose a module to continue</p>
      </header>

      <section className="auth-selection-grid" aria-label="Module selection">
        {MODULE_OPTIONS.map((module) => (
          <article key={module.id} className={module.staggerClass}>
            <button
              type="button"
              className="module-selection-card w-100 h-100 text-start border-0 bg-white"
              onClick={() => navigate(module.path)}
            >
              <span className="module-selection-card__icon">
                <i className={`ti ${module.icon}`} aria-hidden />
              </span>
              <h2 className="module-selection-card__title">{module.title}</h2>
              <p className="module-selection-card__description mb-0">{module.description}</p>
              <span className="module-selection-card__cta">
                Continue
                <i className="ti ti-arrow-right ms-1" aria-hidden />
              </span>
            </button>
          </article>
        ))}
      </section>
    </section>
  );
};
