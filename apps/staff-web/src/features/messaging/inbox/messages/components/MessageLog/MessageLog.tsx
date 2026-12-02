import { Button, t } from '@ab/web-kit';
import { JumpToLatest } from '@/features/messaging/inbox/messages/components/JumpToLatest';
import { useCallsEnabled, WithThreadCalls } from '@/features/messaging/calls';
import { ReplyActionsProvider } from '@/features/messaging/inbox/messages/reply-actions';
import { LogItems } from './LogItems';
import { useLogView } from './use-log-view';
import type { LogViewProps, MessageLogProps } from './MessageLog.types';

const BOX = {
  shell:
    'min-h-[240px] shell:min-h-0 shell:flex-1 shell:overflow-y-auto shell:overscroll-contain shell:pe-1',
  phone: 'min-h-0 flex-1 overflow-y-auto overscroll-contain bg-sunk px-2.5 py-3',
};

/** Stays pinned to the newest unless scrolled up; her own send always snaps to the bottom. */
export function MessageLog({ lessons, ...props }: MessageLogProps) {
  // The chat's WhatsApp calls (docs/28) among the messages; nothing is asked while calls are off.
  const log = useCallsEnabled() ? (
    <WithThreadCalls phone={props.phone}>
      {(calls) => <LogView {...props} calls={calls} />}
    </WithThreadCalls>
  ) : (
    <LogView {...props} />
  );
  return lessons ? (
    <ReplyActionsProvider phone={props.phone} lessons={lessons}>
      {log}
    </ReplyActionsProvider>
  ) : (
    log
  );
}

interface OlderProps {
  hasMore: boolean;
  loading: boolean;
  onOlder: () => void;
}

function OlderButton({ hasMore, loading, onOlder }: OlderProps) {
  if (!hasMore) return null;
  return (
    <div className="mb-3 flex justify-center">
      <Button size="sm" variant="ghost" disabled={loading} onClick={onOlder}>
        {loading ? t.common.loading : t.inbox.loadOlder}
      </Button>
    </div>
  );
}

function LogView(p: LogViewProps) {
  const { anchor, fill = 'shell', canCall = false } = p;
  const view = useLogView(p);
  return (
    <div ref={view.box} className={BOX[fill]} onScroll={view.onScroll}>
      <OlderButton hasMore={p.hasMore} loading={p.loadingOlder} onOlder={p.onOlder} />
      <div role="log" aria-label={t.messages.log}>
        <LogItems
          items={view.items}
          now={view.now}
          corrected={view.corrected}
          waitingKeys={p.waitingKeys}
          canCall={canCall}
        />
      </div>
      {(anchor !== undefined || view.awayAt !== null) && (
        <JumpToLatest count={anchor ? 0 : view.unseen} onJump={anchor?.onNewest ?? view.jump} />
      )}
    </div>
  );
}
