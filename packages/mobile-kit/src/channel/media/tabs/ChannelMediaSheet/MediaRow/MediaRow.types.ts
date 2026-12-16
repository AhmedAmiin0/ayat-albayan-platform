import type { ChannelMediaItem } from '@ab/shared';

/** One row of the saved media list: a group's heading, or one saved item. */
export type MediaRowData =
  | { kind: 'head'; key: string; text: string }
  | { kind: 'item'; key: string; item: ChannelMediaItem };

export interface MediaRowProps {
  row: MediaRowData;
  /** Opens a file or link outside the app (the system viewer, the browser). */
  onOpen: (url: string) => void;
}
