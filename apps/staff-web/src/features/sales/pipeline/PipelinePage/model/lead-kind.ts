import type { PipelineCard } from '@ab/shared';
import { t } from '@ab/web-kit';
import { createElement } from 'react';
import { LeadCard } from '@/features/sales/pipeline/LeadCard';
import type { CardKind, CardsContext } from './board.types';

/** The lead card on the shared board and list; a locked card is never dragged. */
export const leadKind = (ctx: CardsContext): CardKind<PipelineCard> => ({
  keyOf: (card) => card.lead_id,
  emptyText: t.crm.pipeline.states.empty,
  render: (card, onBoard) =>
    createElement(LeadCard, {
      card,
      ...ctx,
      draggable: onBoard && ctx.canMove && card.locked === null,
      pending: ctx.pendingId === card.lead_id,
    }),
});
