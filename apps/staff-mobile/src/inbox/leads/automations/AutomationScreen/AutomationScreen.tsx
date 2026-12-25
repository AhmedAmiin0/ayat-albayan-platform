import {
  Button,
  EmptyState,
  ErrorState,
  LazyList,
  ListRow,
  Notice,
  Screen,
  t,
} from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { AutomationsOff } from '@/inbox/leads/automations/AutomationsOff';
import { TestSheet } from './TestSheet';
import { useAutomationScreen } from './use-automation-screen';

/** One automation on the phone: its state, a test on a team number, and its run log. */
export function AutomationScreen() {
  const s = useAutomationScreen();
  if (!s.allowed) return <AutomationsOff message={s.offText} onBack={s.back} />;
  return (
    <Screen>
      <BackHeader title={s.title} onBack={s.back} />
      {s.failed && <ErrorState onRetry={s.retry} message={t.crm.automations.error} />}
      <ListRow title={t.crm.automations.columns.state} subtitle={s.state} />
      {s.note && <Notice message={s.note} />}
      <Button
        variant="secondary"
        label={t.crm.automations.test}
        onPress={s.openTest}
        disabled={s.testOff}
      />
      <LazyList
        paged={s.runs}
        keyExtractor={(run) => run.id}
        renderItem={({ item }) => <ListRow title={item.name} subtitle={item.line} />}
        ListEmptyComponent={<EmptyState title={t.crm.automations.emptyRuns} />}
      />
      <TestSheet id={s.id} open={s.testing} onClose={s.closeTest} />
    </Screen>
  );
}
