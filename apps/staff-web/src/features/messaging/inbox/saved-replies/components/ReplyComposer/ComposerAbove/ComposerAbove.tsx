import { RepliesPanel } from '@/features/messaging/inbox/saved-replies/components/RepliesPanel';
import { StagedChip } from '@/features/messaging/inbox/saved-replies/components/StagedChip';
import type { ComposerAboveProps } from './ComposerAbove.types';

/** The picker panel and the staged attachment's chip, above the message row. */
export function ComposerAbove({ picker, listId, dialogs, staged, ...chip }: ComposerAboveProps) {
  return (
    <>
      {picker.open && (
        <RepliesPanel
          picker={picker}
          listId={listId}
          onAdd={dialogs.add}
          onEdit={dialogs.edit}
          onDelete={dialogs.remove}
        />
      )}
      {staged && (
        <StagedChip
          staged={staged}
          pending={chip.pending}
          onRemove={chip.onRemove}
          onRetry={chip.onRetry}
        />
      )}
    </>
  );
}
