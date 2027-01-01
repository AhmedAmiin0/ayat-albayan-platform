import type { ChannelRef } from '@ab/client-core';
import type { ZoomPhotoProps } from '../../../../chat-ui/photo/PhotoViewer';

export interface ChannelMediaSheetProps {
  open: boolean;
  refs: ChannelRef;
  onClose: () => void;
}

/** How a saved item opens: the app's choice for photos, and the viewer's setter. */
export interface OpenHow {
  inApp: boolean;
  show: (photo: ZoomPhotoProps) => void;
}
