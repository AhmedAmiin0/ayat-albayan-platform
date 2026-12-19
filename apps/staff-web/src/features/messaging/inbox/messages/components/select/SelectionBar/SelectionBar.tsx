import { Button, Icon, t } from '@ab/web-kit';
import { ForwardDialog } from '@/features/messaging/inbox/messages/forward/ForwardDialog';
import { useSelectionBar } from './use-selection-bar';

/** In the reply box's place while selecting (board Main): how many, copy, forward, cancel. */
export function SelectionBar() {
  const bar = useSelectionBar();
  if (!bar.on) return null;
  return (
    <div
      role="toolbar"
      aria-label={t.inbox.multi.bar}
      className="flex shrink-0 flex-wrap items-center gap-2 border-t border-rule bg-page px-2 py-2"
    >
      <p aria-live="polite" className="text-sm font-semibold text-ink">
        {bar.count}
      </p>
      <Button variant="secondary" size="sm" disabled={bar.empty} onClick={bar.copy}>
        <Icon name="copy" />
        {t.inbox.copy.action}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={bar.forwardable.length === 0}
        onClick={bar.openForward}
      >
        <Icon name="forward" />
        {t.inbox.forward.action}
      </Button>
      <Button variant="ghost" size="sm" className="ms-auto" onClick={bar.cancel}>
        {t.crm.inbox.select.clear}
      </Button>
      {bar.forwarding && (
        <ForwardDialog
          messages={bar.forwardable}
          many
          from={bar.phone}
          onClose={bar.closeForward}
          onDone={bar.forwarded}
        />
      )}
    </div>
  );
}
