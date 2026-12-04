import { Pressable, View } from 'react-native';
import { useTheme } from '@ab/mobile-kit';
import { RowLine } from './RowLine';
import { lineStyle, pressStyle } from './row-style';
import type { SalesLessonRowProps } from './SalesLessonRow.types';
import { useSalesLessonRow } from './use-sales-lesson-row';

/** Like Today's LessonRow (docs/29 §4): one 44pt button to the details, no buttons on it. */
export function SalesLessonRow(props: SalesLessonRowProps) {
  const { color } = useTheme();
  const { inset, opens, open, line, label, hint } = useSalesLessonRow(props);
  return (
    <View
      style={{
        paddingVertical: 10,
        ...(inset
          ? { paddingHorizontal: 16 }
          : { borderBottomWidth: 1, borderBottomColor: color.rule }),
      }}
    >
      {opens ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          onPress={open}
          style={pressStyle(color.sunk)}
        >
          <RowLine {...line} />
        </Pressable>
      ) : (
        <View style={lineStyle}>
          <RowLine {...line} />
        </View>
      )}
    </View>
  );
}
