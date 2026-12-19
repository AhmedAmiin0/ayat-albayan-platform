import { Switch, t } from '@ab/web-kit';
import { useAvailabilityToggle } from './use-availability-toggle';

/** Whether auto-assign may give this person new chats. */
export function AvailabilityToggle() {
  const v = useAvailabilityToggle();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-2">
      <span id={v.labelId}>{t.crm.inbox.actions.available}</span>
      <Switch
        labelledBy={v.labelId}
        words={{ on: t.crm.inbox.screen.availOn, off: t.crm.inbox.screen.availOff }}
        checked={v.checked}
        disabled={v.busy}
        onCheckedChange={v.set}
      />
    </div>
  );
}
