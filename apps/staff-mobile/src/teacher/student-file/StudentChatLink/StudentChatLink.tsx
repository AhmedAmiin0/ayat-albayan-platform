import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import type { StudentChatLinkProps } from './StudentChatLink.types';

/** The last block of the lesson part of the file (docs/72 Part 7 item 7): the way to the chat. */
export function StudentChatLink({ studentId }: StudentChatLinkProps) {
  return (
    <View testID="student-chat-link" style={{ gap: space[2] }}>
      <SectionLabel>{t.teacherLessonPanel.chat.title}</SectionLabel>
      <Note>{t.teacherLessonPanel.chat.hint}</Note>
      <Button
        label={t.teacherLessonPanel.chat.open}
        variant="secondary"
        onPress={() => router.push(`/teacher/messages/${studentId}`)}
      />
    </View>
  );
}
