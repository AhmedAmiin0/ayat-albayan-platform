import { Pressable } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { slotTimes } from '../../../../lib/time/slots/slot-text';
import { type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import type { SlotButtonProps } from './SlotButton.types';
import { slotPressStyle } from './slot-button.helpers';

/** A free start: big viewer time, the student's clock under it; picked = inverse (docs/07 §6). */
export function SlotButton(props: SlotButtonProps) {
  const { startsAt, tz, viewer, selected, onPick, role = 'radio' } = props;
  const { color } = useTheme();
  const { main, local } = slotTimes(startsAt, tz, viewer);
  const ink = selected ? color.onInverse : color.ink;
  const body = type.size.body;
  const numbers = { fontVariant: ['tabular-nums' as const] };
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'button' ? {} : { checked: selected }}
      accessibilityLabel={local ? `${main}${t.common.listSeparator}${local}` : main}
      onPress={() => onPick(startsAt)}
      style={slotPressStyle({ color, selected })}
    >
      <AppText style={{ fontFamily: type.ui[600], fontSize: body, color: ink, ...numbers }}>
        {main}
      </AppText>
      {local ? (
        <AppText
          style={{
            fontFamily: type.ui[400],
            fontSize: type.size['2xs'],
            color: selected ? color.onInverse : color.ink2,
            ...numbers,
          }}
        >
          {local}
        </AppText>
      ) : null}
    </Pressable>
  );
}
