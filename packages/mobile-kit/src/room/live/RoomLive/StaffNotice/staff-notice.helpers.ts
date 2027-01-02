import { t } from '../../../../lib/i18n/i18n';
import type { StaffNoticeProps } from './StaffNotice.types';

interface StaffText {
  message: string;
  /** A camera may stay off; a microphone's notice waits until someone can be heard again. */
  closes: boolean;
}

/** Who turned which device off, and how to turn it on again; null while none was. */
export function staffText({
  mutedByStaff,
  camByStaff,
}: Pick<StaffNoticeProps['controls'], 'mutedByStaff' | 'camByStaff'>): StaffText | null {
  const { mute } = t.classroom;
  const { mutedHint, cam } = t.mobileRoom;
  const texts = [
    {
      on: mutedByStaff && camByStaff,
      lines: [mute.byStaff, mute.camByStaff, cam.reopenBothHint],
      closes: false,
    },
    { on: mutedByStaff, lines: [mute.byStaff, mutedHint], closes: false },
    { on: camByStaff, lines: [mute.camByStaff, cam.reopenHint], closes: true },
  ];
  const text = texts.find(({ on }) => on);
  return text ? { message: text.lines.join('\n'), closes: text.closes } : null;
}
