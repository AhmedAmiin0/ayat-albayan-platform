import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { AppText, SwitchRow } from '../../../../ui';
import { permOnRow } from './book-perm-switch.helpers';
import type { BookPermSwitchProps } from './BookPermSwitch.types';

/** One state for the lesson: every family row turns the same students' marking on or off. */
export function BookPermSwitch({ perm, role }: BookPermSwitchProps) {
  const { color } = useTheme();
  const shown = permOnRow(perm, role);
  if (shown === null) return null;
  return (
    <SwitchRow
      label={t.bookRoom.perm}
      testID="room-book-perm"
      value={shown.on}
      onChange={shown.set}
    >
      {shown.group ? (
        <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
          {shown.meeting ? t.bookRoom.permAllMeeting : t.bookRoom.permAll}
        </AppText>
      ) : null}
    </SwitchRow>
  );
}
