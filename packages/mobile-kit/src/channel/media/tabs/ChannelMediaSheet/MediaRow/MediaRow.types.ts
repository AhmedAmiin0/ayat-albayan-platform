import type { ChannelMediaItem } from '@ab/shared';

/** One row of the saved media list: a group's heading, or one saved item. */
export type MediaRowData =
  | { kind: 'head'; key: string; text: string }
  | { kind: 'item'; key: string; item: ChannelMediaItem };

export interface MediaRowProps {
  row: MediaRowData;
  /** Opens an item that has a link: in the app's photo viewer, or outside the app. */
  onOpen: (item: ChannelMediaItem & { url: string }) => void;
}
