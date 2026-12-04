import { QuoteStrip } from '@/inbox/messages/components/QuoteStrip';
import { EditStrip } from '@/inbox/composer/edit/EditStrip';
import { SavedReplyChip } from '@/inbox/saved-replies/components/SavedReplyChip';
import { SlashSuggestions } from '@/inbox/saved-replies/quick-list/SlashSuggestions';
import { OpenRow } from '@/inbox/threads-list/OpenRow';
import type { OpenPanelProps } from './OpenPanel.types';

/** The strips, the saved-reply helpers and the row, while a message may go. */
export function OpenPanel({ replies, contact, row }: OpenPanelProps) {
  return (
    <>
      <QuoteStrip />
      <EditStrip />
      {replies.staged ? (
        <SavedReplyChip file={replies.staged.file} onRemove={replies.clearStaged} />
      ) : null}
      {replies.search !== null ? (
        <SlashSuggestions search={replies.search} contact={contact} onFill={replies.fill} />
      ) : null}
      <OpenRow {...row} />
    </>
  );
}
