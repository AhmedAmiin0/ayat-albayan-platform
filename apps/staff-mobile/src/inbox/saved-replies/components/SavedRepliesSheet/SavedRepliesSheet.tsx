import { ManageReplies } from '@/inbox/saved-replies/quick-list/ManageReplies';
import { FILL_FRAME } from '@/inbox/saved-replies/quick-list/FillReplyForm';
import { ReplySheetFrame } from '@/inbox/saved-replies/quick-list/ReplySheetFrame';
import { PickList } from './PickList';
import type { SavedRepliesSheetProps } from './SavedRepliesSheet.types';
import { SheetHeader } from './SheetHeader';
import { useSavedRepliesSheet } from './use-saved-replies-sheet';

/** Mounted only while open, so the list is fetched on demand. */
export function SavedRepliesSheet({ onClose, onPick, form }: SavedRepliesSheetProps) {
  const s = useSavedRepliesSheet();
  if (form) {
    return (
      <ReplySheetFrame onClose={onClose} tall name={FILL_FRAME}>
        {form}
      </ReplySheetFrame>
    );
  }
  return (
    <ReplySheetFrame onClose={onClose}>
      <SheetHeader manageLabel={s.manageLabel} onToggle={s.toggleManage} />
      {s.manage ? (
        <ManageReplies mine={s.mine} state={s.state} />
      ) : (
        <PickList
          query={s.query}
          onSearch={s.setQuery}
          tab={s.tab}
          onTab={s.setTab}
          shown={s.shown}
          onPick={onPick}
          empty={{ failed: s.failed, pending: s.pending, line: s.empty, onRetry: s.retry }}
        />
      )}
    </ReplySheetFrame>
  );
}
