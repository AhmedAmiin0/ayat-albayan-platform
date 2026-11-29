import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { usePermissions, t } from '@ab/web-kit';
import { savedRepliesQuery } from '@/features/messaging/inbox';
import { useReplyDialogs } from '@/features/messaging/inbox';
import { SavedRepliesHeader } from './SavedRepliesHeader';
import { SavedRepliesStatus } from './SavedRepliesStatus';
import { SavedRepliesTable } from './SavedRepliesTable';

const S = t.savedReplies;

/** Read-only without saved_replies.manage; personal replies are managed from the chat. */
export function SavedRepliesTab() {
  const replies = useQuery(savedRepliesQuery);
  const manage = usePermissions().can('saved_replies.manage');
  const dialogs = useReplyDialogs('shared');
  const headingId = useId();
  const shared = (replies.data ?? []).filter((r) => r.scope === 'shared');
  const hasShared = shared.length > 0;
  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-3">
      <SavedRepliesHeader headingId={headingId} manage={manage} onAdd={dialogs.add} />
      {!manage && <p className="text-sm text-ink-2">{S.readOnly}</p>}
      <SavedRepliesStatus
        pending={replies.isPending}
        failed={replies.isError}
        empty={replies.data !== undefined && !hasShared}
        onRetry={() => void replies.refetch()}
      />
      {hasShared && (
        <SavedRepliesTable
          labelledBy={headingId}
          replies={shared}
          manage={manage}
          onEdit={dialogs.edit}
          onDelete={dialogs.remove}
        />
      )}
      {dialogs.dialogs}
    </section>
  );
}
