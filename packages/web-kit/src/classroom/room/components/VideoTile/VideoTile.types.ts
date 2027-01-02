import type { ReactNode } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

export type AttachVideo = (tileKey: string, el: HTMLVideoElement) => () => void;

export interface VideoTileProps {
  tile: TileView;
  attach: AttachVideo;
  action?: ReactNode;
  /** This viewer's big view: a button that enlarges this tile (or returns from it). */
  enlarge?: { focused: string | null; toggle: (key: string) => void } | undefined;
  /**
   * One of the small tiles beside a shared page. On phones it is upright, like the pictures phones
   * send, and keeps the face free: the staff's tools are in the list of people there.
   */
  strip?: boolean;
  className?: string;
}
