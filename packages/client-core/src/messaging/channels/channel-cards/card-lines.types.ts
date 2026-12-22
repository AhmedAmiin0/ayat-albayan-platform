import type { PluralForm } from '@ab/core';
import type { ChannelCard, ChannelCardType, LessonResourceKind } from '@ab/shared';
import type { ChannelCardIcon, ChannelCardTone } from './card-look.schemas';

/** The words a card reads (studentChannel.cards of ar.json / en.json). */
export interface ChannelCardWords {
  rescheduleRequest: string;
  proposed: string;
  rescheduleAccepted: string;
  rescheduleDeclined: string;
  newTime: string;
  keptTime: string;
  lessonStarted: string;
  endsAt: string;
  /** One string per Arabic count form, `{n}` the minutes. */
  lessonEnded: Readonly<Record<PluralForm, string>>;
  lessonReopened: string;
  lessonResource: string;
  resourceKinds: Readonly<Record<LessonResourceKind, string>>;
  meetingInvite: string;
  meetingAt: string;
  now: string;
}

export interface ChannelCardContext {
  words: ChannelCardWords;
  /** An instant in the viewer's zone (packages/time formatters in each kit). */
  timeText: (iso: string) => string;
}

/** What a card bubble shows: its title, one detail line, its glyph and tone, its actions. */
export interface ChannelCardLines {
  title: string;
  detail: string | null;
  icon: ChannelCardIcon;
  tone: ChannelCardTone;
  /** A reschedule request: the teacher may accept or decline it. */
  decides: boolean;
  /** A meeting invite opens the meeting; a lesson resource its file or link. */
  opens: boolean;
}

export type ChannelCardOf<K extends ChannelCardType> = Extract<ChannelCard, { type: K }>;
export type ChannelCardLinesFns = {
  readonly [K in ChannelCardType]: (
    card: ChannelCardOf<K>,
    ctx: ChannelCardContext,
  ) => ChannelCardLines;
};
