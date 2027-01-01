import type { DeviceNoticeProps } from '../DeviceNotice.types';

export type NoticeFixProps = Pick<
  DeviceNoticeProps,
  'device' | 'label' | 'spoken' | 'busy' | 'onFix'
>;
