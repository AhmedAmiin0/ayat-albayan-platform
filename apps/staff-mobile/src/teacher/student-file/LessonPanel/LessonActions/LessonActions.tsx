import { View } from 'react-native';
import { AppText, Button, space, t, type, useTheme } from '@ab/mobile-kit';
import type { LessonActionsProps } from './LessonActions.types';

/**
 * The next lesson's two actions: move it, or cancel it (it returns to the package). From its
 * start both stay visible but disabled, the reason beside them and as their hint.
 */
export function LessonActions({ onMove, onCancel, closedReason }: LessonActionsProps) {
  const { color } = useTheme();
  const closed = closedReason !== null;
  const hint = closedReason ?? undefined;
  return (
    <View style={{ gap: space[1] }}>
      <View
        accessibilityLabel={t.teacherLessonPanel.actions}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}
      >
        <Button
          label={t.teacherLessonPanel.reschedule}
          variant="secondary"
          disabled={closed}
          accessibilityHint={hint}
          onPress={onMove}
        />
        <Button
          label={t.teacherLessonPanel.cancel}
          variant="danger"
          disabled={closed}
          accessibilityHint={hint}
          onPress={onCancel}
        />
      </View>
      {closedReason ? (
        <AppText style={{ color: color.ink2, fontSize: type.size.xs }}>{closedReason}</AppText>
      ) : null}
    </View>
  );
}
