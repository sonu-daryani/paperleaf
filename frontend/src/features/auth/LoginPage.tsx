import { useForm, FormProvider, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import { Button } from '../../components/atoms/Button';
import { FieldController } from '../../components/molecules/FieldController';
import { SecurityCodeField } from '../../components/molecules/SecurityCodeField';
import { Form } from '../../components/molecules/Form';
import { Alert } from '../../components/molecules/Alert';
import type { RootState, AppDispatch } from '../../app/store';
import { login } from './authSlice';
import { ROUTES } from '../../utils/paths';

const DEMO_PASSWORD = 'Demo@1234';
const DEMO_ACCOUNTS = [
  { role: 'Superadmin', hint: 'Everything, including users and masters', email: 'demo.admin@paperleaf.test' },
  { role: 'HQ', hint: 'Stock in, approve sub-centre requests', email: 'demo.hq@paperleaf.test' },
  { role: 'Sub-centre', hint: 'Order from HQ, serve branches', email: 'demo.subcentre@paperleaf.test' },
  { role: 'Branch', hint: 'Order from its sub-centre', email: 'demo.branch@paperleaf.test' },
];
const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false';

const generateSecurityCode = (): string =>
  Math.floor(1000 + Math.random() * 9000).toString();

const createLoginSchema = (securityCode: string) =>
  z.object({
    email: z.string().email('Enter a valid email address').min(1, 'Email is required'),
    password: z.string().min(1, 'Password is required'),
    securityCode: z
      .string()
      .min(1, 'Security code is required')
      .refine((val) => val === securityCode, {
        message: 'Security code does not match. Try again or refresh the code.',
      }),
  });

type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;

export const LoginPage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { status, error, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [securityCode, setSecurityCode] = useState(generateSecurityCode);
  const [captchaError, setCaptchaError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(ROUTES.SELECTION);
    }
  }, [isAuthenticated, navigate]);

  const loginSchema = useMemo(() => createLoginSchema(securityCode), [securityCode]);

  const methods = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', securityCode: '' },
    mode: 'onBlur',
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
    setValue,
  } = methods;

  const refreshSecurityCode = () => {
    setSecurityCode(generateSecurityCode());
    setCaptchaError('');
    setValue('securityCode', '');
  };

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
    setValue('securityCode', securityCode, { shouldValidate: true });
  };

  const onSubmit = async (data: LoginFormValues) => {
    if (data.securityCode !== securityCode) {
      setCaptchaError('Security code does not match. Try again or refresh the code.');
      refreshSecurityCode();
      return;
    }

    setCaptchaError('');
    const result = await dispatch(login({ email: data.email, password: data.password }));
    if (login.fulfilled.match(result)) {
      navigate(ROUTES.SELECTION);
    } else {
      refreshSecurityCode();
    }
  };

  const securityError = captchaError || errors.securityCode?.message;

  return (
    <section className="auth-shell auth-shell--login">
      <aside className="auth-shell__brand auth-fade-in">
        <header className="auth-shell__brand-inner">
          <img
            src="/logo.svg"
            width={88}
            height={88}
            alt=""
            className="auth-shell__logo"
          />
          <h1 className="auth-shell__title">Paperleaf</h1>
          <p className="auth-shell__subtitle">Publication &amp; Magazine Portal</p>
          <p className="auth-shell__tagline">
            Secure access for requisitions, stock, and publication management across centres.
          </p>
        </header>
      </aside>

      <main className="auth-shell__main">
        <article className="auth-card auth-slide-up">
          <header className="auth-card__header">
            <img
              src="/logo.svg"
              width={56}
              height={56}
              alt="Paperleaf"
              className="auth-card__logo-mobile"
            />
            <h2 className="auth-card__title">Welcome back</h2>
            <p className="auth-card__subtitle">Sign in with your registered email</p>
          </header>

          <FormProvider {...methods}>
            <Form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              {error && (
                <Alert severity="error" message={error} className="auth-form__alert" />
              )}

              <FieldController
                name="email"
                type="email"
                label="Email address"
                placeholder="you@example.com"
                required
                leadingIcon="ti-mail"
                autoFocus
              />
              <FieldController
                name="password"
                type="password"
                label="Password"
                placeholder="Enter your password"
                required
                showPasswordToggle
                leadingIcon="ti-lock"
              />
              <Controller
                name="securityCode"
                control={control}
                render={({ field }) => (
                  <SecurityCodeField
                    code={securityCode}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    onRefresh={refreshSecurityCode}
                    error={securityError}
                    required
                  />
                )}
              />

              <Button
                type="submit"
                color="primary"
                variant="contained"
                size="large"
                isLoading={status === 'loading'}
                className="auth-form__submit pl-btn w-100"
              >
                {status === 'loading' ? 'Signing in…' : 'Sign in'}
              </Button>

              <p className="auth-form__footer">
                <button type="button" className="auth-form__link" disabled>
                  Forgot password?
                </button>
                <span className="auth-form__footer-note">Contact your administrator for access.</span>
              </p>
            </Form>
          </FormProvider>

          {SHOW_DEMO && (
            <section className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3" aria-label="Demo accounts">
              <h3 className="m-0 mb-1 text-sm font-semibold text-slate-800">Try a demo account</h3>
              <p className="m-0 mb-2 text-xs text-slate-500">
                Pick a role to fill the form, then press Sign in. Password for all: <code>{DEMO_PASSWORD}</code>
              </p>
              <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
                {DEMO_ACCOUNTS.map((a) => (
                  <li key={a.email}>
                    <button
                      type="button"
                      onClick={() => fillDemo(a.email)}
                      className="w-full cursor-pointer rounded-lg border border-emerald-200 bg-white px-2.5 py-2 text-left hover:border-emerald-500"
                    >
                      <span className="block text-sm font-semibold text-slate-800">{a.role}</span>
                      <span className="block text-[0.7rem] leading-snug text-slate-500">{a.hint}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>
    </section>
  );
};
