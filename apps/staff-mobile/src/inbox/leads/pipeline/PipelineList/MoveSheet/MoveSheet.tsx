import { Sheet, t } from '@ab/mobile-kit';
import type { MoveSheetProps } from './MoveSheet.types';

/**
 * The move sheet of a lead or a deal, with every stage; a confirm replaces the list in the same
 * sheet (never a sheet over a sheet).
 */
export function MoveSheet({ title, returnFocus, onClose, children }: MoveSheetProps) {
  return (
    <Sheet
      open={title !== null}
      onClose={onClose}
      testID="pipeline-move-sheet"
      label={title ?? t.crm.pipeline.card.move}
      title={title ?? t.crm.pipeline.card.move}
      size="large"
      scroll
      returnFocus={returnFocus}
    >
      {children}
    </Sheet>
  );
}
