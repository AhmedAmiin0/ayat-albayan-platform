import type { CamTurn, TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomIconName } from '@ab/web-kit/classroom/room/components/room-icons';
import { SMALL_SIGN } from '@ab/web-kit/classroom/room/components/small-sign';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { CameraTurning, TurnCameraProps } from './TurnCamera.types';

export const LABEL = t.mobileRoom.controls.switchCamera;

/** What the button draws and does; `none`: this is no phone with a front and a back camera. */
const STATES = {
  none: null,
  ready: { sign: 'turn', busy: false, motion: '' },
  // The picture is dark while it turns, so the sign says that it does.
  busy: { sign: 'clock', busy: true, motion: 'motion-safe:animate-pulse' },
} as const satisfies Record<CamTurn, { sign: RoomIconName; busy: boolean; motion: string } | null>;

const LARGE = { target: 'bg-card text-ink', sign: '' };
const SMALL = {
  target: 'place-items-start justify-items-end bg-transparent p-1 text-ink hover:bg-transparent',
  sign: SMALL_SIGN,
};

const isOwnPicture = ({ isLocal, kind, hasVideo }: TileView): boolean =>
  isLocal && kind === 'camera' && hasVideo;

const NO_TURN: CameraTurning = { state: 'none', press: () => undefined };

/** The button on this tile, or null where there is nothing to turn. */
export function turnView({ tile, turn = NO_TURN, small }: TurnCameraProps) {
  const state = isOwnPicture(tile) ? STATES[turn.state] : null;
  return (
    state && {
      ...state,
      look: small ? SMALL : LARGE,
      onClick: state.busy ? undefined : turn.press,
    }
  );
}
