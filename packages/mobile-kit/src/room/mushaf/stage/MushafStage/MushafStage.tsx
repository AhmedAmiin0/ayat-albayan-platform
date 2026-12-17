import { ScrollView, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { FollowBanner } from '../../panel/FollowBanner';
import { GuardianWatch } from '../../panel/GuardianWatch';
import { StudentTools } from '../../panel/StudentTools';
import { TeacherTools } from '../../panel/TeacherTools';
import { MarkLegend } from '../MarkLegend';
import { MushafToolbar } from '../MushafToolbar';
import { PageStatus } from '../PageStatus';
import { PageText } from '../PageText';
import type { MushafStageProps } from './MushafStage.types';
import { useMushafStage } from './use-mushaf-stage';

/**
 * The shared page in place of the room's videos: page turns, the page in its frame, and the
 * viewer's own tools under it (the teacher's, the student's, the guardian's status line).
 */
export function MushafStage(props: MushafStageProps) {
  const { color } = useTheme();
  const s = useMushafStage(props);
  return (
    <View
      testID="mushaf-stage"
      accessibilityLabel={t.mushaf.stage}
      accessibilityState={{ busy: !s.ready }}
      style={{ flex: 1, gap: space[2] }}
    >
      <MushafToolbar room={props.room} />
      <FollowBanner room={props.room} />
      <ScrollView contentContainerStyle={{ gap: space[3], paddingHorizontal: space[3] }}>
        <View
          style={{
            gap: space[4],
            padding: space[4],
            borderRadius: shape.radius.lg,
            borderWidth: shape.radius.xs,
            borderColor: color.goldSoft,
            backgroundColor: color.page,
          }}
        >
          {s.text ? (
            <PageText key={s.text.p} room={props.room} pen={s.pen} page={s.text} face={s.face} />
          ) : (
            <PageStatus failed={s.failed} onRetry={s.retry} />
          )}
          <MarkLegend />
          <AppText style={{ textAlign: 'center', fontSize: type.size['2xs'], color: color.ink3 }}>
            {t.mushaf.credit}
          </AppText>
        </View>
        <GuardianWatch room={props.room} page={s.text} />
        <StudentTools room={props.room} pen={s.pen} />
        <TeacherTools room={props.room} pen={s.pen} page={s.text} face={s.face} />
      </ScrollView>
    </View>
  );
}
