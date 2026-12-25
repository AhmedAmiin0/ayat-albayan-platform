import { Button, Notice, t } from '@ab/mobile-kit';
import type { StopAutomationsRowProps } from './StopAutomationsRow.types';
import { useStopAutomationsRow } from './use-stop-automations-row';

/** The person sheet's stop: only with the section on, inbox.send and an open run. */
export function StopAutomationsRow(props: StopAutomationsRowProps) {
  const s = useStopAutomationsRow(props);
  if (!s.shown) return null;
  return (
    <>
      <Button
        variant="danger"
        label={t.crm.automations.stopForContact}
        onPress={s.stop}
        busy={s.busy}
      />
      {s.done && <Notice message={t.crm.automations.stoppedForContact} />}
      {s.error && <Notice message={s.error} />}
    </>
  );
}
