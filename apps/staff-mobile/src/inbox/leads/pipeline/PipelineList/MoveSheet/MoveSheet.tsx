import { Sheet, t } from '@ab/mobile-kit';
import { cardName } from '@/inbox/leads/pipeline/pipeline-words';
import { MoveBody } from './MoveBody';
import type { MoveSheetProps } from './MoveSheet.types';

/**
 * The move sheet with all 8 stages; a confirm replaces the list in the same sheet (never a sheet
 * over a sheet); a locked card shows one sentence and no stages.
 */
export function MoveSheet({ card, returnFocus, onClose, ...rest }: MoveSheetProps) {
  const title =
    card === null
      ? t.crm.pipeline.card.move
      : t.crm.pipeline.move.title.replace('{name}', cardName(card));
  return (
    <Sheet
      open={card !== null}
      onClose={onClose}
      testID="pipeline-move-sheet"
      label={title}
      title={title}
      size="large"
      scroll
      returnFocus={returnFocus}
    >
      {card === null ? null : <MoveBody card={card} {...rest} />}
    </Sheet>
  );
}
