import { PageContainer, PageHeader } from '../components/page-layout';
import { DisputeForm } from '../components/support/DisputeForm';

export const SupportPage = () => (
  <PageContainer width="default" className="pl-support-page-wrap">
    <PageHeader
      title="Support"
      subtitle="Submit a formal dispute for review by the support team. For quick questions, use the chat button at the bottom-right of the screen."
    />
    <div className="pl-support-page pl-support-page--dispute-only">
      <DisputeForm />
    </div>
  </PageContainer>
);
