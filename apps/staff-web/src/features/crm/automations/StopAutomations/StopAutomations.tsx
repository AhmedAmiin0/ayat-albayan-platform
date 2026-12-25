import { Button, FormAlert, InlineConfirm, t } from '@ab/web-kit';
import type { StopAutomationsProps } from './StopAutomations.types';
import { useStopAutomations } from './use-stop-automations';

/** The chat's stop for one client: only with the section on, inbox.send and an open run. */
export function StopAutomations(props: StopAutomationsProps) {
  const v = useStopAutomations(props);
  if (!v.shown) return null;
  return (
    <section className="grid gap-1">
      <Button
        variant="danger-quiet"
        onClick={v.ask}
        disabled={v.busy}
        className="justify-self-start"
      >
        {t.crm.automations.stopForContact}
      </Button>
      {v.asking && (
        <InlineConfirm
          message={t.crm.automations.confirmStop}
          confirmLabel={t.crm.automations.stopForContact}
          onConfirm={v.stop}
          onCancel={v.cancel}
          tone="danger"
        />
      )}
      {v.done && (
        <p role="status" className="text-xs text-ok">
          {t.crm.automations.stoppedForContact}
        </p>
      )}
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </section>
  );
}
