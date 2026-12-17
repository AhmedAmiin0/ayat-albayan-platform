import { ScrollView, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { FollowBanner } from '../../panel/FollowBanner';
import { GuardianWatch } from '../../panel/GuardianWatch';
import { StudentTools } from '../../panel/StudentTools';
import { TeacherPen } from '../../panel/TeacherPen';
import { TeacherTools } from '../../panel/TeacherTools';
import { MarkLegend } from '../MarkLegend';
import { MushafToolbar } from '../MushafToolbar';
import { PageNotes } from '../PageNotes';
import { PageStatus } from '../PageStatus';
import { PageText } from '../PageText';
import type { MushafStageProps } from './MushafStage.types';
import { useMushafStage } from './use-mushaf-stage';

/**
 * The shared page in place of the room's videos: page turns and the follow banner on top, the
 * page and the teacher's switches and marks scrolling, the tools and status lines pinned below.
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
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space[3], paddingHorizontal: space[3] }}
      >
        <View
          style={{
            gap: space[4],
            padding: space[4],
            borderRadius: shape.radius.lg,
            borderWidth: shape.stroke.bold,
            borderColor: color.goldSoft,
            backgroundColor: color.page,
          }}
        >
          {s.shown ? <PageNotes room={props.room} page={s.shown} /> : null}
          {s.shown ? (
            <PageText key={s.shown.p} room={props.room} pen={s.pen} page={s.shown} face={s.face} />
          ) : (
            <PageStatus problem={s.problem} />
          )}
          <MarkLegend />
          <AppText style={{ textAlign: 'center', fontSize: type.size['2xs'], color: color.ink3 }}>
            {t.mushaf.credit}
          </AppText>
        </View>
        <TeacherTools room={props.room} page={s.text} face={s.face} />
      </ScrollView>
      <View testID="mushaf-pinned" style={{ gap: space[2], paddingHorizontal: space[3] }}>
        <GuardianWatch room={props.room} page={s.text} />
        <StudentTools room={props.room} pen={s.pen} />
        <TeacherPen room={props.room} pen={s.pen} />
      </View>
    </View>
  );
}
