import type { ChannelCard, ChannelCardType } from '@ab/shared';
import type { CardActionContext, CardBubbleActions } from './card-bubble.types';

type Of<T extends ChannelCardType> = Extract<ChannelCard, { type: T }>;
type Act<T extends ChannelCardType> = (card: Of<T>, ctx: CardActionContext) => CardBubbleActions;
type Strategy = { [T in ChannelCardType]: Act<T> };

const NONE: CardBubbleActions = {};
const none = (): CardBubbleActions => NONE;

/** Both answers or none: a request answered in the thread is closed (docs/72 Part 7 item 2). */
function requestActions(card: Of<'reschedule_request'>, ctx: CardActionContext) {
  const { onAccept, onDecline, pendingRequestId } = ctx.actions ?? {};
  if (!onAccept || !onDecline || ctx.answered.has(card.request_id)) return NONE;
  return {
    onAccept: () => onAccept(card),
    onDecline: (...note: [string?]) => onDecline(card, ...note),
    pending: pendingRequestId === card.request_id,
  };
}

function inviteActions(card: Of<'meeting_invite'>, ctx: CardActionContext) {
  const open = ctx.actions?.onOpen;
  return open ? { onOpen: () => open(card) } : NONE;
}

function resourceActions(card: Of<'lesson_resource'>, ctx: CardActionContext) {
  const open = ctx.actions?.onOpenResource;
  return open ? { onOpen: () => open(card) } : NONE;
}

const ACTIONS: Strategy = {
  reschedule_request: requestActions,
  meeting_invite: inviteActions,
  reschedule_answer: none,
  lesson_started: none,
  lesson_ended: none,
  lesson_reopened: none,
  lesson_resource: resourceActions,
};

const run = <T extends ChannelCardType>(type: T, card: Of<T>, ctx: CardActionContext) =>
  ACTIONS[type](card, ctx);

/** The buttons one card bubble shows for this viewer, bound to the card they act on. */
export const cardBubbleActions = (card: ChannelCard, ctx: CardActionContext): CardBubbleActions =>
  run(card.type, card, ctx);

/** The requests a reschedule_answer card in these rows already answered. */
export function answeredRequestIds(
  rows: readonly { card?: ChannelCard | null | undefined }[],
): ReadonlySet<string> {
  return new Set(
    rows.flatMap(({ card }) => (card?.type === 'reschedule_answer' ? [card.request_id] : [])),
  );
}
