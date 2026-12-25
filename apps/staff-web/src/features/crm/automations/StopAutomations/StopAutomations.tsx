import { Button, FormAlert, t } from '@ab/web-kit';
import type { StopAutomationsProps } from './StopAutomations.types';
import { useStopAutomations } from './use-stop-automations';

/** «أوقف الأتمتة لهذا العميل»: only with the section on, inbox.send and an open run. */
export function StopAutomations(props: StopAutomationsProps) {
  const v = useStopAutomations(props);
  if (!v.shown) return null;
  return (
    <section className="grid gap-1">
      <Button
        variant="danger-quiet"
        onClick={v.stop}
        disabled={v.busy}
        className="justify-self-start"
      >
        {t.crm.automations.stopForContact}
      </Button>
      {v.done && (
        <p role="status" className="text-xs text-ok">
          {t.crm.automations.stoppedForContact}
        </p>
      )}
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </section>
  );
}
