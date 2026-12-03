import { TextComposer } from '@/features/messaging/inbox/composer/components/TextComposer';
import { SavedRepliesButton } from '@/features/messaging/inbox/saved-replies/components/SavedRepliesButton';
import { ComposerAbove } from './ComposerAbove';
import type { ReplyComposerProps } from './ReplyComposer.types';
import { useReplyComposer } from './use-reply-composer';

/** Only inside the 24 h window; a pick fills the box and nothing leaves before send. */
export function ReplyComposer(props: ReplyComposerProps) {
  const s = useReplyComposer(props);
  const above = (
    <ComposerAbove
      picker={s.picker}
      listId={s.listId}
      dialogs={s.dialogs}
      staged={s.staged}
      pending={s.filePending}
      onRemove={s.onRemoveStaged}
      onRetry={s.onRetryStaged}
    />
  );
  return (
    <>
      <TextComposer
        phone={s.phone}
        leading={
          <>
            {props.leading}
            <SavedRepliesButton pressed={s.repliesPressed} onClick={s.picker.toggle} />
          </>
        }
        extras={{ ...s.extras, above }}
      />
      {s.dialogs.dialogs}
    </>
  );
}
