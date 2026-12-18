import type { PluralForm } from '@ab/core';

/** The banner's words (lessonLive of ar.json / en.json). */
export interface RunningBannerWords {
  running: string;
  /** «{name}»: whose lesson, on the chat list's top bar. */
  runningWith: string;
  /** One string per Arabic count form, `{n}` the minutes. */
  elapsed: Readonly<Record<PluralForm, string>>;
  /** «{time}»: the planned end. */
  endsAt: string;
  timeUp: string;
  join: string;
  back: string;
}

export interface RunningBannerContext {
  words: RunningBannerWords;
  /** The planned end in the viewer's zone (packages/time formatters in each kit). */
  endsText: string;
  /** Whose lesson (a list of several); absent in the lesson's own chat. */
  name?: string | undefined;
}

/** What the banner says, the same on web and phone. */
export interface RunningBannerLines {
  title: string;
  /** «N min in · ends 5:45 pm», or «N min in · the lesson time is over» past ends_at. */
  meta: string;
  /** The words read as one line. */
  label: string;
  /** «Join», or «Back to the lesson» when inside; null when the server refuses a join back. */
  action: string | null;
  lessonId: string;
}
