import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, raisedCard } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { roomWords } from '../../look';
import { ToolPicker } from '../ToolPicker';
import type { TeacherPenProps } from './TeacherPen.types';
import { useTeacherPen } from './use-teacher-pen';

/** The leader's teaching tool, pinned under the page so it stays in reach while she reads. */
export function TeacherPen(props: TeacherPenProps) {
  const { color } = useTheme();
  const pen = useTeacherPen(props);
  if (!pen.leads) return null;
  return (
    <View
      accessibilityLabel={roomWords(props.room).tools.title}
      style={{ gap: space[1], padding: space[2], ...raisedCard(color, shape.radius.lg) }}
    >
      <ToolPicker room={props.room} pen={props.pen} />
      <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{t.mushaf.hint}</AppText>
    </View>
  );
}
