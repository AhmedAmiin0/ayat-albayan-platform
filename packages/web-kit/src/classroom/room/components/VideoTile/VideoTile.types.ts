import type { ReactNode, RefObject } from 'react';
import type { AttachVideo, TileView } from '@ab/web-kit/classroom/room/components/room-types';

export interface VideoTileProps {
  tile: TileView;
  attach: AttachVideo;
  action?: ReactNode;
  className?: string;
}

export interface VideoTileView {
  ref: RefObject<HTMLVideoElement | null>;
  label: string;
  videoClass: string;
  /** A camera tile whose mic is off says so. */
  showMuted: boolean;
}
