import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, raisedCard } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { ToolPicker } from '../ToolPicker';
import type { StudentToolsProps } from './StudentTools.types';
import { useStudentTools } from './use-student-tools';

/** The student's point and shade tools, while the teacher allows them. */
export function StudentTools(props: StudentToolsProps) {
  const { color } = useTheme();
  const s = useStudentTools(props);
  if (!s.shown) return null;
  return (
    <View
      testID="mushaf-student-tools"
      style={{ gap: space[2], padding: space[4], ...raisedCard(color, shape.radius.lg) }}
    >
      <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>
        {t.mushaf.studentHint}
      </AppText>
      <ToolPicker room={props.room} pen={props.pen} />
    </View>
  );
}
