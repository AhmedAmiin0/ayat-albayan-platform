import { t } from '@ab/web-kit';
import { ThreadSideSheet } from '@/features/messaging/inbox/threads/pane/ThreadSideSheet';
import { ThreadSide } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadSide';
import { ThreadToast } from '@/features/messaging/inbox/threads/pane/ThreadPane/ThreadToast';
import type { ThreadSheetOpenerProps } from './ThreadSheetOpener.types';

/** The side panel as a sheet; a toast raised inside the open sheet shows there. */
export function ThreadSheetOpener({ view }: ThreadSheetOpenerProps) {
  if (!view.panel) return null;
  return (
    <ThreadSideSheet
      compact
      label={view.isLead ? t.inbox.leadSheet : t.inbox.subscriptionSheet}
      open={view.sheet}
      onOpenChange={view.setSheet}
    >
      <ThreadSide view={view} />
      {view.sheetOpen && <ThreadToast view={view} />}
    </ThreadSideSheet>
  );
}
