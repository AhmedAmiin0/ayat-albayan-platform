import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, raisedCard, Section } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { MarksList } from '../MarksList';
import { PermSwitches } from '../PermSwitches';
import { ToolPicker } from '../ToolPicker';
import type { TeacherToolsProps } from './TeacherTools.types';
import { useTeacherTools } from './use-teacher-tools';

/**
 * The leader's tools under the page: the teaching tool, the students' permissions and the
 * lesson's marks with the save to the report.
 */
export function TeacherTools(props: TeacherToolsProps) {
  const { color } = useTheme();
  const tt = useTeacherTools(props);
  if (!tt.leads) return null;
  return (
    <View style={{ gap: space[4], padding: space[4], ...raisedCard(color, shape.radius.lg) }}>
      <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{t.mushaf.share.note}</AppText>
      <Section title={t.mushaf.tools.title}>
        <ToolPicker room={props.room} pen={props.pen} />
        <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{t.mushaf.hint}</AppText>
      </Section>
      <PermSwitches room={props.room} />
      <MarksList room={props.room} page={props.page} face={props.face} />
    </View>
  );
}
