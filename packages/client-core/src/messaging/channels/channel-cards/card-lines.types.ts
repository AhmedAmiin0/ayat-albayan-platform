import type { ChannelCard, ChannelCardType, LessonResourceKind } from '@ab/shared';

/** The words a card reads (studentChannel.cards of ar.json / en.json). */
export interface CardWords {
  rescheduleRequest: string;
  proposed: string;
  rescheduleAccepted: string;
  rescheduleDeclined: string;
  newTime: string;
  keptTime: string;
  lessonStarted: string;
  endsAt: string;
  lessonEnded: string;
  lessonResource: string;
  resourceKinds: Readonly<Record<LessonResourceKind, string>>;
  meetingInvite: string;
  meetingAt: string;
  now: string;
}

export interface CardContext {
  words: CardWords;
  /** An instant in the viewer's zone (packages/time formatters in each kit). */
  timeText: (iso: string) => string;
}

export type CardIcon =
  | 'calendar'
  | 'check'
  | 'cross'
  | 'play'
  | 'stop'
  | 'file'
  | 'link'
  | 'voice'
  | 'video';
export type CardTone = 'brand' | 'success' | 'danger' | 'neutral';

/** What a card bubble shows: its title, one detail line, its glyph and tone, its actions. */
export interface CardLines {
  title: string;
  detail: string | null;
  icon: CardIcon;
  tone: CardTone;
  /** A reschedule request: the teacher may accept or decline it. */
  decides: boolean;
  /** A meeting invite: it opens the meeting. */
  opens: boolean;
}

export type CardOf<K extends ChannelCardType> = Extract<ChannelCard, { type: K }>;
export type CardLinesFns = {
  readonly [K in ChannelCardType]: (card: CardOf<K>, ctx: CardContext) => CardLines;
};
