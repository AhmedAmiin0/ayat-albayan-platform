import { channelCardOf, type ChannelCard, type ChannelCardType } from '@ab/shared';

type Of<T extends ChannelCardType> = Extract<ChannelCard, { type: T }>;
type Served = { [T in ChannelCardType]: (card: Of<T>) => Of<T> };
const asStored = <C>(card: C): C => card;

/**
 * Card fields the installed apps (staff 0.9.0 and 0.10.0, family 1.0.x and 1.1.0) do not know:
 * their strict card schemas drop the whole card, so the thread view leaves these fields out. No
 * app reads them; the stored card keeps them for the one-card-per-subject index (20261228000910).
 */
const SERVED: Served = {
  lesson_ended: ({ ended_at: _stored, ...card }) => card,
  lesson_started: asStored,
  lesson_reopened: asStored,
  reschedule_request: asStored,
  reschedule_answer: asStored,
  lesson_resource: asStored,
  meeting_invite: asStored,
};

const serve = <T extends ChannelCardType>(type: T, card: Of<T>): Of<T> => SERVED[type](card);

/** A stored card as the thread view sends it, or null when this api cannot read it. */
export function servedCard(raw: unknown): ChannelCard | null {
  const card = channelCardOf(raw);
  return card && serve(card.type, card);
}
