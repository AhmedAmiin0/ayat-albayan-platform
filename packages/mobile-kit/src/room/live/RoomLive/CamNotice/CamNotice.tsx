import { CameraOffIcon } from '../../../../ui';
import { DeviceNotice } from '../DeviceNotice';
import type { CamNoticeProps } from './CamNotice.types';
import { camNoticeView } from './cam-notice.helpers';

/** The phone refuses the camera that was just pressed: why, and the one tap that helps. */
export function CamNotice(props: CamNoticeProps) {
  const { off, onClose } = props;
  return (
    <DeviceNotice
      device="cam"
      problem={off.problem}
      Icon={CameraOffIcon}
      said={off.said}
      onClose={onClose}
      {...camNoticeView(props)}
    />
  );
}
