import type { ChannelRef } from '@ab/client-core';

export interface ChannelMediaSheetProps {
  open: boolean;
  refs: ChannelRef;
  onClose: () => void;
}
