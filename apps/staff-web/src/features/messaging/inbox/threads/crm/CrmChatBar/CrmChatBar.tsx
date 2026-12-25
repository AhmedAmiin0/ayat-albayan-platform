import { Button, FormAlert, cn, t } from '@ab/web-kit';
import { CHIP } from '@/features/messaging/inbox/threads/crm/crm-words';
import { AssignPicker } from './AssignPicker';
import type { CrmChatBarProps } from './CrmChatBar.types';
import { SnoozePicker } from './SnoozePicker';
import { useCrmChatBar } from './use-crm-chat-bar';
import { ViewingNow } from './ViewingNow';

/** Above the log: status, who handles the chat and who else has it open (Main board). */
export function CrmChatBar(props: CrmChatBarProps) {
  const v = useCrmChatBar(props);
  if (!v.words) return null;
  return (
    <div
      role="group"
      aria-label={t.crm.inbox.actions.assignTitle}
      className="grid shrink-0 gap-2 pb-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(CHIP, v.words.tone)}>{v.words.status}</span>
        {v.words.assigned && <span className="text-sm text-ink-2">{v.words.assigned}</span>}
        {v.canClaim && (
          <Button size="sm" disabled={v.busy} onClick={v.claim}>
            {t.crm.inbox.actions.claim}
          </Button>
        )}
        {v.canAssign && (
          <AssignPicker
            value={v.words.assigneeId}
            people={v.people}
            disabled={v.busy}
            onPick={v.assign}
          />
        )}
        {v.canSnooze && <SnoozePicker disabled={v.busy} onPick={v.snooze} />}
        {v.actions.map((a) => (
          <Button
            key={a.kind}
            size="sm"
            variant="secondary"
            disabled={v.busy}
            onClick={() => v.change(a.kind)}
          >
            {a.label}
          </Button>
        ))}
      </div>
      <ViewingNow lines={v.words.viewing} />
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </div>
  );
}
