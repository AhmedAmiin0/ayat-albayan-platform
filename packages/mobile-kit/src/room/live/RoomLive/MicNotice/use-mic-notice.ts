import { useWindowDimensions } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { useAnnounce } from '../../../screen/use-announce';
import { fixesNow, lineBox } from './mic-notice.helpers';
import type { MicNoticeProps } from './MicNotice.types';

export function useMicNotice({ off, onFix, onSettings }: MicNoticeProps) {
  const { fontScale } = useWindowDimensions();
  const { message, label, spoken, settings } = fixesNow()[off.problem];
  const { trying, tryingSpoken } = t.mobileRoom.mic;
  useAnnounce(message, off.said);
  return {
    box: lineBox(fontScale),
    message,
    label: off.trying ? trying : label,
    spoken: off.trying ? tryingSpoken : spoken,
    fix: settings ? onSettings : onFix,
  };
}
