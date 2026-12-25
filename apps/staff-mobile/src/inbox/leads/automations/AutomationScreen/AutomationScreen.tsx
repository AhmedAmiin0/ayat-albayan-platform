import { Button, EmptyState, LazyList, ListRow, Screen, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import { OffScreen } from '@/inbox/leads/crm/contacts/parts/OffScreen';
import type { AutomationScreenProps } from './AutomationScreen.types';
import { TestSheet } from './TestSheet';
import { useAutomationScreen } from './use-automation-screen';

/** One automation on the phone: its state, a test on a team number, and its run log. */
export function AutomationScreen(props: AutomationScreenProps) {
  const s = useAutomationScreen(props);
  if (!s.allowed) return <OffScreen title={t.crm.automations.title} onBack={s.back} />;
  return (
    <Screen>
      <BackHeader title={s.title} onBack={s.back} />
      <ListRow title={t.crm.automations.columns.state} subtitle={s.state} />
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
      <TestSheet id={props.id} open={s.testing} onClose={s.closeTest} />
    </Screen>
  );
}
