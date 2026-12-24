import { Tabs, t } from '@ab/web-kit';
import { PreviewBanner } from '@/features/messaging/inbox/threads/crm/PreviewBanner';
import type { CrmReplyProps } from './CrmReply.types';
import { NoteComposer } from './NoteComposer';
import { useCrmReply } from './use-crm-reply';

/**
 * Today's reply box, with an internal-note tab beside it; read-only in preview. The box keeps its
 * place when a chat opened from a link gets its tabs, so focus and a picked file are not lost.
 */
export function CrmReply(props: CrmReplyProps) {
  const v = useCrmReply(props);
  if (v.preview) return <PreviewBanner as={v.preview} />;
  return (
    <div className={v.notes ? 'grid shrink-0 gap-2' : 'contents'}>
      {v.notes && (
        <Tabs
          label={t.crm.inbox.screen.composerModes}
          tabs={v.tabs}
          value={v.mode}
          onChange={v.setMode}
        />
      )}
      {v.notes && v.mode === 'note' ? <NoteComposer id={v.id} /> : props.reply}
    </div>
  );
}
