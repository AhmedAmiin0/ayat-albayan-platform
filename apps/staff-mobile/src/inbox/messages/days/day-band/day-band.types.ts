import type { ViewToken } from 'react-native';
import type { Frame, Viewport } from '@ab/mobile-kit';
import type { DayRow, Loaded } from '@/inbox/messages/days/day-separators';

export interface Live extends Loaded {
  fontScale: number;
  frames: Map<string, Frame>;
  tokens: readonly ViewToken<DayRow>[];
  view: Viewport | null;
  /** The floating chip's measured pill height (0 until it has shown once). */
  chip: number;
}

/** What the list's render passes in: the rows as they are now and the text scale. */
export type Sync = Pick<Live, 'rows' | 'more' | 'fontScale'>;
