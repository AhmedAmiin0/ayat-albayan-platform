import { counted } from '@ab/core';
import type { ChannelCard, ChannelCardType } from '@ab/shared';
import type {
  ChannelCardContext,
  ChannelCardLines,
  ChannelCardLinesFns,
  ChannelCardOf,
} from './card-lines.types';

const fill = (text: string, value: string): string => text.replace(/\{\w+\}/u, value);

const plain = { decides: false, opens: false } as const;

const LINES: ChannelCardLinesFns = {
  reschedule_request: (card, { words, timeText }) => ({
    ...{ title: words.rescheduleRequest, icon: 'calendar', tone: 'brand' },
    detail: fill(words.proposed, timeText(card.proposed_starts_at)),
    ...{ decides: true, opens: false },
  }),
  reschedule_answer: (card, { words, timeText }) => ({
    title: card.accepted ? words.rescheduleAccepted : words.rescheduleDeclined,
    detail: fill(card.accepted ? words.newTime : words.keptTime, timeText(card.starts_at)),
    ...{ icon: card.accepted ? 'check' : 'cross', tone: card.accepted ? 'success' : 'danger' },
    ...plain,
  }),
  lesson_started: (card, { words, timeText }) => ({
    ...{ title: words.lessonStarted, detail: fill(words.endsAt, timeText(card.ends_at)) },
    ...{ icon: 'play', tone: 'success' },
    ...plain,
  }),
  lesson_ended: (card, { words }) => ({
    ...{ title: counted(words.lessonEnded, card.minutes), detail: null },
    ...{ icon: 'stop', tone: 'neutral' },
    ...plain,
  }),
  lesson_reopened: (_card, { words }) => ({
    ...{ title: words.lessonReopened, detail: null },
    ...{ icon: 'play', tone: 'success' },
    ...plain,
  }),
  lesson_resource: (card, { words }) => ({
    ...{ title: words.lessonResource, detail: words.resourceKinds[card.kind] },
    ...{ icon: card.kind === 'file' ? 'file' : card.kind, tone: 'brand' },
    ...{ decides: false, opens: true },
  }),
  meeting_invite: (card, { words, timeText }) => ({
    title: words.meetingInvite,
    detail: card.starts_at ? fill(words.meetingAt, timeText(card.starts_at)) : words.now,
    ...{ icon: 'video', tone: 'brand', decides: false, opens: true },
  }),
};

const linesOf = <K extends ChannelCardType>(
  card: ChannelCardOf<K>,
  ctx: ChannelCardContext,
): ChannelCardLines => LINES[card.type](card, ctx);

/** A card's bubble text in the viewer's words and zone (the same on web and the phone). */
export const cardLines = (card: ChannelCard, ctx: ChannelCardContext): ChannelCardLines =>
  linesOf(card, ctx);
