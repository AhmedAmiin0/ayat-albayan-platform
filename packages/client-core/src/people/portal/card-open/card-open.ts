import type { ChannelCard, ChannelCardType, LessonResourceList } from '@ab/shared';
import type { CardOpeners } from './card-open.types';

type Of<T extends ChannelCardType> = Extract<ChannelCard, { type: T }>;
type Openers = { [T in ChannelCardType]: (card: Of<T>, open: CardOpeners) => void };

const nothing = (): void => undefined;

const OPENERS: Openers = {
  meeting_invite: (card, open) => open.meeting(card.meeting_id),
  lesson_resource: (card, open) =>
    open.resource({ lessonId: card.lesson_id, resourceId: card.resource_id }),
  lesson_started: nothing,
  lesson_ended: nothing,
  lesson_reopened: nothing,
  reschedule_request: nothing,
  reschedule_answer: nothing,
};

const run = <T extends ChannelCardType>(type: T, card: Of<T>, open: CardOpeners) =>
  OPENERS[type](card, open);

/**
 * A family chat's card open (docs/72 Part 7 items 6, 8): an invite opens its meeting, a resource
 * its link; a notice opens nothing.
 */
export const cardOpener =
  (open: CardOpeners) =>
  (card: ChannelCard): void =>
    run(card.type, card, open);

/** The resource's signed link from its lesson's list; null once taken down or with no link. */
export const resourceUrlOf = (list: LessonResourceList, resourceId: string): string | null =>
  list.items.find((item) => item.id === resourceId)?.url ?? null;
