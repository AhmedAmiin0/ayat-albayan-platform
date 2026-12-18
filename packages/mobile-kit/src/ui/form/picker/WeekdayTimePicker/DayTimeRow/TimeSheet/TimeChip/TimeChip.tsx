import { Pressable, View } from 'react-native';
import { useTheme } from '../../../../../../../theme';
import { AppText } from '../../../../../../primitives/AppText';
import { chip as chipStyle, chipCell, chipSub, chipTime } from '../../../weekday-time-picker.style';
import { chipInk } from './time-chip.helpers';
import type { TimeChipProps } from './TimeChip.types';

/** One time as a radio: its clock, then ✓ picked or ▲ the weeks it is busy in. */
export function TimeChip({ chip, onPick }: TimeChipProps) {
  const { color } = useTheme();
  const ink = chipInk(color, chip);
  return (
    <View style={chipCell}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={chip.name}
        accessibilityHint={chip.hint}
        accessibilityState={{ checked: chip.checked, disabled: chip.disabled }}
        disabled={chip.disabled}
        onPress={() => onPick(chip.time)}
        style={chipStyle(ink)}
      >
        <AppText style={chipTime(ink.ink)}>{chip.label}</AppText>
        {chip.sub === null ? null : <AppText style={chipSub(ink.sub)}>{chip.sub}</AppText>}
      </Pressable>
    </View>
  );
}
