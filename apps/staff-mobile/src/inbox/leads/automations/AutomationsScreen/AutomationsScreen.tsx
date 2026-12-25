import { EmptyState, ErrorState, InsetGroup, Screen, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import { AutomationRow } from './AutomationRow';
import { useAutomationsScreen } from './use-automations-screen';

/** The automations list: a switch per row (confirmed before on); editing stays on the web. */
export function AutomationsScreen() {
  const s = useAutomationsScreen();
  if (!s.allowed) return <OffScreen title={t.crm.automations.title} onBack={s.back} />;
  return (
    <Screen scroll>
      <BackHeader title={t.crm.automations.title} onBack={s.back} />
      {s.failed && <ErrorState onRetry={s.retry} message={t.crm.automations.error} />}
      {s.empty && <EmptyState title={t.crm.automations.empty} />}
      <InsetGroup testID="automations-list">
        {s.rows.map((row) => (
          <AutomationRow key={row.id} row={row} />
        ))}
      </InsetGroup>
    </Screen>
  );
}
