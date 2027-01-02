import { CameraOffIcon } from '../../../../ui';
import { DeviceNotice } from '../DeviceNotice';
import type { CamNoticeProps } from './CamNotice.types';
import { camNoticeView } from './cam-notice.helpers';

/** No one sees this person though the camera was asked for: why, and the one tap that helps. */
export function CamNotice(props: CamNoticeProps) {
  const { off, onClose } = props;
  return (
    <DeviceNotice
      device="cam"
      problem={off.problem}
      Icon={CameraOffIcon}
      said={off.said}
      busy={off.trying}
      onClose={onClose}
      {...camNoticeView(props)}
    />
  );
}
