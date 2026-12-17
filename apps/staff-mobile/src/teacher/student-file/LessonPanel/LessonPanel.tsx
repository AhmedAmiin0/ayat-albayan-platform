import { View } from 'react-native';
import { AppText, Button, ChannelLessonBar, space, t, type, useTheme } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { LessonResources } from '@/teacher/student-file/LessonResources';
import { StudentChatLink } from '@/teacher/student-file/StudentChatLink';
import { LessonForms } from './LessonForms';
import type { LessonPanelProps } from './LessonPanel.types';
import { useLessonPanel } from './use-lesson-panel';

/**
 * The top of her student file (docs/72 Part 7 item 7), in this order: the next lesson with its
 * way in, its actions (move, cancel), its materials, then the chat.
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
          <View
            accessibilityLabel={t.teacherLessonPanel.actions}
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}
          >
            <Button
              label={t.teacherLessonPanel.reschedule}
              variant="secondary"
              onPress={() => v.open('move')}
            />
            <Button
              label={t.teacherLessonPanel.cancel}
              variant="danger"
              onPress={() => v.open('cancel')}
            />
          </View>
        ) : null}
        {v.notice ? <Note>{v.notice}</Note> : null}
        <LessonForms lesson={v.next} form={v.form} tz={p.tz} open={v.open} done={v.done} />
      </View>
      {v.next ? <LessonResources lessonId={v.next.lesson_id} /> : null}
      <StudentChatLink studentId={p.studentId} />
    </View>
  );
}
