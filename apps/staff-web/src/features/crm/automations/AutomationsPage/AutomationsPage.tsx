import { Button, Cartouche, EmptyState, FormAlert, PageHead, QueryState, t } from '@ab/web-kit';
import { AutomationsOff } from '@/features/crm/automations/AutomationsOff';
import { AutomationsTable } from './AutomationsTable';
import { useAutomationsPage } from './use-automations-page';

/** The automations section: one table of automations and the new-automation button. */
export function AutomationsPage() {
  const v = useAutomationsPage();
  if (!v.on) return <AutomationsOff />;
  if (!v.canManage) return <FormAlert>{t.crm.automations.noRight}</FormAlert>;
  return (
    <>
      <PageHead>
        <Cartouche>{t.crm.automations.title}</Cartouche>
        <Button className="ms-auto" onClick={v.create} disabled={v.creating}>
          {t.crm.automations.new}
        </Button>
      </PageHead>
      {v.error && <FormAlert className="mb-3">{v.error}</FormAlert>}
      <QueryState
        query={v.query}
        rows={6}
        errorText={t.crm.automations.error}
        isEmpty={v.isEmpty}
        empty={
          <EmptyState title={t.crm.automations.empty}>{t.crm.automations.emptyHint}</EmptyState>
        }
      >
        {(data) => <AutomationsTable rows={data.items} />}
      </QueryState>
    </>
  );
}
