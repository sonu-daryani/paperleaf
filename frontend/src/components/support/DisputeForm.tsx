import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form } from '../molecules/Form';
import { FieldController } from '../molecules/FieldController';
import { Button } from '../atoms/Button';
import { Alert } from '../molecules/Alert';
import { supportApi, type DisputeCategory } from '../../services/supportApi';

const DISPUTE_CATEGORIES: { value: DisputeCategory; label: string }[] = [
  { value: 'billing', label: 'Billing / payments' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'stock', label: 'Stock' },
  { value: 'requisition', label: 'Requisition' },
  { value: 'account', label: 'Account' },
  { value: 'other', label: 'Other' },
];

const disputeSchema = z.object({
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  category: z.enum(['billing', 'delivery', 'stock', 'requisition', 'account', 'other']),
  referenceNumber: z.string().optional(),
  description: z.string().min(20, 'Please describe the issue in at least 20 characters'),
});

type DisputeFormValues = z.infer<typeof disputeSchema>;

const fieldSpacing = 'pl-field--support-block';

export function DisputeForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const methods = useForm<DisputeFormValues>({
    resolver: zodResolver(disputeSchema),
    defaultValues: {
      subject: '',
      category: 'other',
      referenceNumber: '',
      description: '',
    },
    mode: 'onBlur',
  });

  const { handleSubmit, reset } = methods;

  const onSubmit = async (data: DisputeFormValues) => {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await supportApi.submitDispute({
        subject: data.subject,
        category: data.category,
        referenceNumber: data.referenceNumber?.trim() || undefined,
        description: data.description,
      });
      setSuccess(res.message || 'Your dispute has been submitted. We will contact you by email.');
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit dispute. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="pl-dispute-form card">
      <header className="pl-dispute-form__header card-header">
        <h2 className="pl-dispute-form__title">Raise a dispute</h2>
        <p className="pl-dispute-form__subtitle">
          Formal issues are reviewed by the support team. Include invoice or requisition numbers when possible.
        </p>
      </header>

      <div className="pl-dispute-form__body card-body">
        {error && <Alert severity="error" message={error} className="mb-3" />}
        {success && <Alert severity="success" message={success} className="mb-3" />}

        <FormProvider {...methods}>
          <Form className="pl-dispute-form__form" onSubmit={handleSubmit(onSubmit)}>
            <div className="pl-dispute-form__fields">
              <FieldController
                name="subject"
                type="text"
                label="Subject"
                required
                placeholder="Brief summary of the issue"
                containerClassName={fieldSpacing}
              />
              <FieldController
                name="category"
                type="select"
                label="Category"
                required
                options={DISPUTE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
                containerClassName={fieldSpacing}
              />
              <FieldController
                name="referenceNumber"
                type="text"
                label="Reference # (optional)"
                placeholder="Invoice, requisition, or payment reference"
                containerClassName={fieldSpacing}
              />
              <FieldController
                name="description"
                type="textarea"
                label="Description"
                required
                placeholder="Describe what happened and what you need resolved…"
                containerClassName={fieldSpacing}
              />
            </div>
            <div className="pl-form__actions pl-dispute-form__actions">
              <Button
                type="submit"
                variant="contained"
                color="primary"
                isLoading={loading}
                className="pl-dispute-form__submit"
              >
                Submit dispute
              </Button>
            </div>
          </Form>
        </FormProvider>
      </div>
    </article>
  );
}
