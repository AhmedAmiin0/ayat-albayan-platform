import type { ReactNode } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { CameraTurning } from '@ab/web-kit/classroom/room/components/TurnCamera';

export interface Props {
  /** Not connected yet, so whether the teacher is inside is not known. */
  joining?: boolean;
  /** One's own camera tile, once it is there. */
  me: TileView | undefined;
  attach: (tileKey: string, el: HTMLVideoElement) => () => void;
  /** One's own tile turns the camera. */
  turn?: CameraTurning | undefined;
  /** The page's countdown to the start, if it has one. */
  note?: ReactNode;
}
