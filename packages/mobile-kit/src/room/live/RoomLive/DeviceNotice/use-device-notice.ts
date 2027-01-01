import { useWindowDimensions } from 'react-native';
import { useAnnounce } from '../../../screen/use-announce';
import { lineBox } from './device-notice.helpers';
import type { DeviceNoticeProps } from './DeviceNotice.types';

export function useDeviceNotice({ message, said }: DeviceNoticeProps) {
  const { fontScale } = useWindowDimensions();
  useAnnounce(message, said);
  return { box: lineBox(fontScale) };
}
