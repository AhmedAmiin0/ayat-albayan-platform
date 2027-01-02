import type { CamTurn, TileView } from '@ab/web-kit/classroom/room/components/room-types';

/** One's own camera on a phone with two: where it stands, and the press that turns it. */
export interface CameraTurning {
  state: CamTurn;
  press: () => void;
}

export interface TurnCameraProps {
  tile: TileView;
  turn?: CameraTurning | undefined;
  /** On a small tile only the sign is drawn, in the corner of the same 44 px target. */
  small?: boolean;
  className?: string;
}
