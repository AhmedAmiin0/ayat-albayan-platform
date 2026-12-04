import { Pressable, View } from 'react-native';
import { useTheme } from '@ab/mobile-kit';
import { RowLine } from './RowLine';
import type { SalesLessonRowProps } from './SalesLessonRow.types';
import { useSalesLessonRow } from './use-sales-lesson-row';

const lineStyle = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 12,
  minHeight: 44,
};

/** Like Today's LessonRow (docs/29 §4): one 44pt button to the details, no buttons on it. */
export function SalesLessonRow(props: SalesLessonRowProps) {
  const { color } = useTheme();
  const { inset, line, label, hint } = useSalesLessonRow(props);
  const { lesson, onOpen } = props;
  return (
    <View
      style={{
        paddingVertical: 10,
        ...(inset
          ? { paddingHorizontal: 16 }
          : { borderBottomWidth: 1, borderBottomColor: color.rule }),
      }}
    >
      {onOpen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={hint}
          onPress={() => onOpen(lesson)}
          style={({ pressed }) => [lineStyle, pressed ? { backgroundColor: color.sunk } : null]}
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
