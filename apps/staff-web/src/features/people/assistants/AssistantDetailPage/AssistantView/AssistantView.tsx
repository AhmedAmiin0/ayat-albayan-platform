import { Link } from '@tanstack/react-router';
import { buttonVariants, Cartouche, EmptyState, PageHead, TabPanel, Tabs, t } from '@ab/web-kit';
import { CommissionLedger } from '@/features/people/assistants/commissions/CommissionLedger';
import { StatementsPanel } from '@/features/people/assistants/statements/StatementsPanel';
import { AssistantTerms } from '@/features/people/assistants/AssistantDetailPage/AssistantTerms';
import { ASSISTANT_DETAIL_TABS_ID } from '@/features/people/assistants/AssistantDetailPage/detail-tabs';
import type { AssistantViewProps } from './AssistantView.types';

export function AssistantView({ assistant, can, tabs, tab, onTab }: AssistantViewProps) {
  if (!assistant) return <EmptyState title={t.assistants.notFound} />;
  return (
    <>
      <PageHead className="mb-3.5">
        <Cartouche>{assistant.name}</Cartouche>
        <Link to="/admin/assistants" className={`${buttonVariants({ variant: 'ghost' })} ms-auto`}>
          {t.assistants.back}
        </Link>
      </PageHead>
      <Tabs
        label={t.assistants.tabs.detailLabel}
        tabs={tabs}
        value={tab}
        onChange={onTab}
        idPrefix={ASSISTANT_DETAIL_TABS_ID}
      />
      <TabPanel idPrefix={ASSISTANT_DETAIL_TABS_ID} value={tab}>
        {tab === 'terms' && <AssistantTerms assistant={assistant} canWrite={can.write} />}
        {tab === 'commissions' && (
          <CommissionLedger assistantId={assistant.id} canWrite={can.write} />
        )}
        {tab === 'statements' && (
          <StatementsPanel assistants={[assistant]} assistantId={assistant.id} can={can} />
        )}
      </TabPanel>
    </>
  );
}
