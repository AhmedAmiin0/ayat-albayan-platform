import type { ReactNode } from 'react';
import type {
  ChannelLessonBarProps as SharedBarProps,
  ChannelLessonBarView as SharedBarView,
} from '@ab/client-core';

/**
 * The shared bar contract (the phone kit takes the same): `refs.audience` 'teacher' or 'portal',
 * and `onJoin` opens the lesson's room in the app.
 */
export interface ChannelLessonBarProps extends SharedBarProps {
  /** Another bar of the chat, pinned with this one and above it. */
  children?: ReactNode;
}

export type ChannelLessonBarView = SharedBarView;
