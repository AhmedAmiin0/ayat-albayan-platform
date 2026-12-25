import { InlineConfirm, ListRow, Notice, SwitchRow, t } from '@ab/mobile-kit';
import type { AutomationRowProps } from './AutomationRow.types';
import { useAutomationRow } from './use-automation-row';

/** One automation: its name opens the log; its switch asks before it goes on. */
export function AutomationRow(props: AutomationRowProps) {
  const r = useAutomationRow(props);
  return (
    <>
      <ListRow title={props.row.name} subtitle={r.state} onPress={r.open} />
      <SwitchRow label={r.switchLabel} value={r.on} disabled={r.locked} onChange={r.onSwitch} />
      {r.asking && (
        <InlineConfirm
          message={t.crm.automations.confirmOn}
          confirmLabel={t.crm.automations.turnOn}
          onConfirm={r.confirmOn}
          onCancel={r.cancel}
          busy={r.busy}
        />
      )}
      {r.error && <Notice message={r.error} />}
    </>
  );
}
