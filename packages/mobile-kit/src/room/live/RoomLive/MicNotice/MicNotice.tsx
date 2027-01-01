import { MicOffIcon } from '../../../../ui';
import { DeviceNotice } from '../DeviceNotice';
import type { MicNoticeProps } from './MicNotice.types';
import { micNoticeView } from './mic-notice.helpers';

/** No one hears this person: why, and the one tap that helps. */
export function MicNotice(props: MicNoticeProps) {
  const { off, onClose } = props;
  return (
    <DeviceNotice
      device="mic"
      problem={off.problem}
      Icon={MicOffIcon}
      said={off.said}
      busy={off.trying}
      onClose={onClose}
      {...micNoticeView(props)}
    />
  );
}
