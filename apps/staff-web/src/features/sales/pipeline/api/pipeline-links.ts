import type { PipelineCard, PipelineMove, PipelineOpens } from '@ab/shared';
import { chatLink } from '@/features/messaging/inbox';
import type { ActionTarget, ChatLink, PipelineBase } from './pipeline.types';

/** The card's chat in the viewer's tree, as the inbox links it. */
export const cardChat = (base: PipelineBase, phone: string): ChatLink =>
  chatLink(base, { phone, page: 1 });

const chatOf = (base: PipelineBase, phone: string): ActionTarget => ({
  kind: 'chat',
  link: cardChat(base, phone),
});

function wizardOf(move: PipelineMove, card: PipelineCard, phone: string): ActionTarget {
  const name = card.name ?? undefined;
  const pkg = move.reason === 'subscribe' ? '8' : undefined;
  return { kind: 'wizard', to: '/admin/book', search: { leadId: card.lead_id, phone, name, pkg } };
}

/** The sales tree never opens /admin: a wizard there is the register dialog, or the chat. */
const IN_SALES: Record<PipelineOpens, (move: PipelineMove) => 'register' | 'chat'> = {
  wizard: (move) => (move.reason === 'book_trial' ? 'register' : 'chat'),
  register: () => 'register',
  chat: () => 'chat',
};

interface TargetAsk {
  move: PipelineMove;
  card: PipelineCard;
  base: PipelineBase;
}

/**
 * Where an action of a card goes: chosen by the tree first, then by what the server says opens. A
 * card with a family always opens the chat (the server names it); no number, nothing opens.
 */
export function actionTarget({ move, card, base }: TargetAsk): ActionTarget | null {
  if (move.opens === null || card.phone === null) return null;
  if (base === 'admin')
    return move.opens === 'wizard' ? wizardOf(move, card, card.phone) : chatOf('admin', card.phone);
  return IN_SALES[move.opens](move) === 'register'
    ? { kind: 'register' }
    : chatOf('sales', card.phone);
}
