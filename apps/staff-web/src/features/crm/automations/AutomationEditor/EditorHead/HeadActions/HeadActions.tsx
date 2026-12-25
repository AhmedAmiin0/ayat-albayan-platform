import { Button, Switch, t } from '@ab/web-kit';
import type { HeadActionsProps } from './HeadActions.types';

/** The switch, the test, save and publish, at the inline end of the head. */
export function HeadActions(p: HeadActionsProps) {
  return (
    <div className="ms-auto flex flex-wrap items-center gap-2">
      <Switch
        checked={p.on}
        onCheckedChange={p.onSwitch}
        words={{ on: t.crm.automations.states.on, off: t.crm.automations.states.off }}
        label={p.switchLabel}
        disabled={p.switchOff}
      />
      <Button variant="secondary" onClick={p.onTest} disabled={p.testOff}>
        {t.crm.automations.test}
      </Button>
      <Button variant="secondary" onClick={p.onSave} disabled={p.saveOff}>
        {t.crm.automations.save}
      </Button>
      <Button onClick={p.onPublish} disabled={p.publishOff}>
        {t.crm.automations.publish}
      </Button>
    </div>
  );
}
