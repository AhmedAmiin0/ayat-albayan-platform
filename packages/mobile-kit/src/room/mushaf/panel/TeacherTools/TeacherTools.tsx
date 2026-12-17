import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, raisedCard } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { MarksList } from '../MarksList';
import { PermSwitches } from '../PermSwitches';
import type { TeacherToolsProps } from './TeacherTools.types';
import { useTeacherTools } from './use-teacher-tools';

/** The leader's panel under the page: the students' permissions and the lesson's marks. */
export function TeacherTools(props: TeacherToolsProps) {
  const { color } = useTheme();
  const tt = useTeacherTools(props);
  if (!tt.leads) return null;
  return (
    <View style={{ gap: space[4], padding: space[4], ...raisedCard(color, shape.radius.lg) }}>
      <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{t.mushaf.share.note}</AppText>
      <PermSwitches room={props.room} />
      <MarksList room={props.room} page={props.page} face={props.face} />
    </View>
  );
}
