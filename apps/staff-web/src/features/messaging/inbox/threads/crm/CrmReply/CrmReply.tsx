import { Tabs, t } from '@ab/web-kit';
import { PreviewBanner } from '@/features/messaging/inbox/threads/crm/PreviewBanner';
import type { CrmReplyProps } from './CrmReply.types';
import { NoteComposer } from './NoteComposer';
import { useCrmReply } from './use-crm-reply';

/** Today's reply box, with an internal-note tab beside it; read-only in preview. */
export function CrmReply(props: CrmReplyProps) {
  const v = useCrmReply(props);
  if (v.preview) return <PreviewBanner as={v.preview} />;
  if (!v.notes) return <>{props.reply}</>;
  return (
    <div className="grid shrink-0 gap-2">
      <Tabs
        label={t.crm.inbox.screen.composerModes}
        tabs={v.tabs}
        value={v.mode}
        onChange={v.setMode}
      />
      {v.mode === 'note' ? <NoteComposer id={v.id} /> : props.reply}
    </div>
  );
}
