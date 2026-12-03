import type { MessageView } from '@ab/shared';

/** Fetched only on tap (W6); a failure stays in the bubble with a retry. */
export interface VideoTileProps {
  message: MessageView;
  phone: string;
  kind: string;
  /** The bubble's menu (reply, forward), as a long press on the tile. */
  onLongPress?: () => void;
}
