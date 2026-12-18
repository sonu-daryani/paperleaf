import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, FormProvider } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { PageContainer, PageHeader, ContentCard } from '../components/page-layout';
import { Form } from '../components/molecules/Form';
import { FieldController } from '../components/molecules/FieldController';
import { Button } from '../components/atoms/Button';
import { Alert } from '../components/molecules/Alert';
import { authApi } from '../services/authApi';
import { ROUTES } from '../utils/paths';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  });

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export const ChangePasswordPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const methods = useForm<ChangePasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onBlur',
  });

  const { handleSubmit, reset } = methods;

  const onSubmit = async (data: ChangePasswordForm) => {
    setError(null);
    setSuccess(false);

    try {
      setLoading(true);
      await authApi.changePassword(data.currentPassword, data.newPassword);
      setSuccess(true);
      reset();
      setTimeout(() => navigate(ROUTES.DASHBOARD), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer width="narrow">
      <PageHeader
        title="Change password"
        subtitle="Update your account password"
      />
      <ContentCard>
        {error && <Alert severity="error" message={error} className="mb-3" />}
        {success && (
          <Alert
            severity="success"
            message="Password changed successfully. Redirecting…"
            className="mb-3"
          />
        )}

        <FormProvider {...methods}>
          <Form onSubmit={handleSubmit(onSubmit)}>
            <FieldController
              name="currentPassword"
              type="password"
              label="Current password"
              placeholder="Enter current password"
              required
              showPasswordToggle
              leadingIcon="ti-lock"
            />
            <FieldController
              name="newPassword"
              type="password"
              label="New password"
              placeholder="At least 6 characters"
              required
              showPasswordToggle
              leadingIcon="ti-key"
              helperText="Minimum 6 characters"
            />
            <FieldController
              name="confirmPassword"
              type="password"
              label="Confirm new password"
              placeholder="Re-enter new password"
              required
              showPasswordToggle
              leadingIcon="ti-key"
            />

            <section className="pl-form__actions">
              <Button
                type="submit"
                variant="contained"
                color="primary"
                isLoading={loading}
                className="flex-grow-1"
              >
                Change password
              </Button>
              <Button
                type="button"
                variant="outlined"
                color="secondary"
                onClick={() => navigate(ROUTES.DASHBOARD)}
                disabled={loading}
              >
                Cancel
              </Button>
            </section>
          </Form>
        </FormProvider>
      </ContentCard>
    </PageContainer>
  );
};
