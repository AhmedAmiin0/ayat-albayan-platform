import { t } from '../../../../lib/i18n/i18n';
import { SwitchCameraIcon } from '../../../../ui';
import { ExpandIcon } from '../../room-icons';
import type { CornerAction, CornerProps } from './Corner.types';

const S = t.classroom.stage;

const zoomAction = ({ tile, actions }: CornerProps): CornerAction => ({
  label: actions.zoomed === tile.key ? S.minimize : S.maximize,
  onPress: () => actions.zoom(tile.key),
  busy: false,
  Icon: ExpandIcon,
});

const switchAction = ({ actions }: CornerProps): CornerAction => ({
  label: t.mobileRoom.controls.switchCamera,
  onPress: actions.switchCamera,
  busy: actions.switching,
  Icon: SwitchCameraIcon,
});

const ownCameraOn = ({ tile }: CornerProps): boolean => tile.local && tile.camOn;

/** A share zooms; one's own live camera switches; any other tile has no corner action. */
export function cornerAction(props: CornerProps): CornerAction | null {
  if (props.tile.screen) return zoomAction(props);
  return ownCameraOn(props) ? switchAction(props) : null;
}
