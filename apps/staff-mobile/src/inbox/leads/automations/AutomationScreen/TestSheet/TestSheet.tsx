import { Button, Field, ListRow, Notice, Sheet, t } from '@ab/mobile-kit';
import type { TestSheetProps } from './TestSheet.types';
import { useTestSheet } from './use-test-sheet';

/** A test run to a team member's phone only; every wait in it lasts 30 seconds. */
export function TestSheet(props: TestSheetProps) {
  const s = useTestSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID="automation-test"
      label={t.crm.automations.test}
      title={t.crm.automations.test}
    >
      <Notice message={t.crm.automations.testHint} />
      <Field label={t.crm.automations.testContact} value={s.search} onChangeText={s.setSearch} />
      {s.contacts.map((c) => (
        <ListRow key={c.id} title={c.name} onPress={() => s.pick(c.id)} />
      ))}
      {s.error && <Notice message={s.error} />}
      {s.started && <Notice message={t.crm.automations.testStarted} />}
      <Button
        label={t.crm.automations.testSend}
        onPress={s.start}
        disabled={s.startOff}
        busy={s.busy}
      />
    </Sheet>
  );
}
