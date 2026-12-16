import type { ChannelRef } from '@ab/client-core';

export interface ChannelMediaDialogProps {
  refs: ChannelRef;
  /** The viewer's zone: the server cuts the days in it, the headings read in it. */
  tz: string;
  onClose: () => void;
}
