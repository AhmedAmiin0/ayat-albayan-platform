import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Cartouche, PageHead, TabPanel, Tabs, t } from '@ab/web-kit';
import { assistantsQuery } from './api';
import { AssistantsList } from './AssistantsList';
import { CommissionLedger } from './commissions/CommissionLedger';
import { StatementsPanel } from './statements/StatementsPanel';
import { useStatementCan } from './statements/use-statement-can';

type Tab = 'list' | 'commissions' | 'statements';
const TABS: { value: Tab; label: string }[] = [
  { value: 'list', label: t.assistants.tabs.list },
  { value: 'commissions', label: t.assistants.tabs.commissions },
  { value: 'statements', label: t.assistants.tabs.statements },
];
const TABS_ID = 'assistants';

/** /admin/assistants (R-ASST-05): the assistants and their terms, the commission ledger, the monthly statements. */
export function AssistantsPage() {
  const [tab, setTab] = useState<Tab>('list');
  const can = useStatementCan();
  const assistants = useQuery(assistantsQuery).data ?? [];
  return (
    <>
      <PageHead className="mb-3.5">
        <Cartouche>{t.assistants.title}</Cartouche>
      </PageHead>
      <Tabs
        label={t.assistants.tabs.label}
        tabs={TABS}
        value={tab}
        onChange={setTab}
        idPrefix={TABS_ID}
      />
      <TabPanel idPrefix={TABS_ID} value={tab}>
        {tab === 'list' && <AssistantsList />}
        {tab === 'commissions' && <CommissionLedger assistants={assistants} canWrite={can.write} />}
        {tab === 'statements' && <StatementsPanel assistants={assistants} can={can} />}
      </TabPanel>
    </>
  );
}
