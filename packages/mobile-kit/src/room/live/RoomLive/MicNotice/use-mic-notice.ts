import { useWindowDimensions } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { useAnnounce } from '../../../screen/use-announce';
import { fixesNow, lineBox } from './mic-notice.helpers';
import type { MicNoticeProps } from './MicNotice.types';

export function useMicNotice({ off, onFix, onSettings }: MicNoticeProps) {
  const { fontScale } = useWindowDimensions();
  const { message, label, settings } = fixesNow()[off.problem];
  useAnnounce(message, off.said);
  return {
    box: lineBox(fontScale),
    message,
    label: off.trying ? t.mobileRoom.mic.trying : label,
    fix: settings ? onSettings : onFix,
  };
}
