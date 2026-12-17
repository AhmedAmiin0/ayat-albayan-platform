import { View } from 'react-native';
import { AppText, ChannelLessonBar, space, t, type, useTheme } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { StudentChatLink } from '@/teacher/student-file/StudentChatLink';
import { LessonActions } from './LessonActions';
import { LessonForms } from './LessonForms';
import { LessonMaterials } from './LessonMaterials';
import { PanelRequests } from './PanelRequests';
import type { LessonPanelProps } from './LessonPanel.types';
import { useLessonPanel } from './use-lesson-panel';

/**
 * The top of her student file (docs/72 Part 7 item 7), in this order: the next lesson with its
 * way in, its actions (move, cancel), a family's pending requests, its materials, then the chat.
 */
export function LessonPanel(p: LessonPanelProps) {
  const { color } = useTheme();
  const v = useLessonPanel(p);
  return (
    <View style={{ gap: space[4] }}>
      <View testID="lesson-panel" style={{ gap: space[2] }}>
        <SectionLabel>{t.teacherLessonPanel.title}</SectionLabel>
        <AppText style={{ color: color.ink, fontFamily: type.ui[600], fontSize: type.size.body }}>
          {v.when}
        </AppText>
        <ChannelLessonBar refs={v.refs} tz={p.tz} onJoin={v.join} busy={v.busy} error={v.error} />
        {v.next ? (
          <LessonActions
            onMove={() => v.open('move')}
            onCancel={() => v.open('cancel')}
            closedReason={v.closedReason}
          />
        ) : null}
        <PanelRequests studentId={p.studentId} tz={p.tz} serverNow={v.serverNow} onDone={v.done} />
        {v.notice ? <Note>{v.notice}</Note> : null}
        <LessonForms lesson={v.next} form={v.form} tz={p.tz} open={v.open} done={v.done} />
      </View>
      <LessonMaterials studentId={p.studentId} tz={p.tz} next={v.next} serverNow={v.serverNow} />
      <StudentChatLink studentId={p.studentId} />
    </View>
  );
}
