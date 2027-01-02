import type { PipelineCard, PipelineMove } from '@ab/shared';
import { useAnsweredSheet } from '@/inbox/leads/pipeline/hooks';

interface Moving {
  card: PipelineCard;
  confirm: PipelineMove | null;
}

/** The open move sheet of a lead; an answer reopens it on its own card to ask a confirmation. */
export function useMoveSheet() {
  const sheet = useAnsweredSheet<PipelineCard, Moving>((card) => card.lead_id);
  return {
    moving: sheet.moving,
    show: sheet.show,
    answered: (card: PipelineCard, confirm: PipelineMove | null = null): boolean =>
      sheet.answered(card, confirm === null ? null : { card, confirm }),
    back: () => sheet.setMoving((m) => (m === null ? null : { ...m, confirm: null })),
  };
}
