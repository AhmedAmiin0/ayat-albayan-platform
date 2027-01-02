import type { ReactNode } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { CameraTurning } from '@ab/web-kit/classroom/room/components/TurnCamera';

export type AttachVideo = (tileKey: string, el: HTMLVideoElement) => () => void;

export interface VideoTileProps {
  tile: TileView;
  attach: AttachVideo;
  /** The staff's tools over the picture; on a tile too narrow for them, in the list of people. */
  action?: ReactNode;
  /** This viewer's big view: a button that enlarges this tile (or returns from it). */
  enlarge?: { focused: string | null; toggle: (key: string) => void } | undefined;
  /** On one's own tile: turns the camera. */
  turn?: CameraTurning | undefined;
  /** One of the small tiles beside a shared page: upright, the face kept free. */
  strip?: boolean;
  className?: string;
}
