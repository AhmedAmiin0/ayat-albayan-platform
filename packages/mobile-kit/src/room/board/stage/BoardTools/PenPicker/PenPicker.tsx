import { View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { space, useTheme } from '../../../../../theme';
import { EraserIcon } from '../../../../live/room-icons';
import { Swatch } from '../Swatch';
import type { PenPickerProps } from './PenPicker.types';

const DOT = space[5];

/** The five pen colours and the eraser: one picked at a time, read out as a radio group. */
export function PenPicker({ pens, eraser, pick, erase }: PenPickerProps) {
  const { color } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t.classroom.board.pen}
      style={{ flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {pens.map((p) => (
        <Swatch
          key={p.pen}
          testID={`board-pen-${p.pen}`}
          label={p.label}
          selected={p.selected}
          onPress={() => pick(p.pen)}
        >
          <View
            style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: p.ink }}
          />
        </Swatch>
      ))}
      <Swatch
        testID="board-eraser"
        label={t.classroom.board.eraser}
        selected={eraser}
        onPress={erase}
      >
        <EraserIcon color={color.coverInk} />
      </Swatch>
    </View>
  );
}
