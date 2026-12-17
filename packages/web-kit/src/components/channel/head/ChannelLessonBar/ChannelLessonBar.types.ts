import type {
  ChannelLessonBarProps as SharedBarProps,
  ChannelLessonBarView as SharedBarView,
} from '@ab/client-core';

/**
 * The shared bar contract (the phone kit takes the same): `refs.audience` 'teacher' or 'portal',
 * and `onJoin` opens the lesson's room in the app.
 */
export type ChannelLessonBarProps = SharedBarProps;

export type ChannelLessonBarView = SharedBarView;
