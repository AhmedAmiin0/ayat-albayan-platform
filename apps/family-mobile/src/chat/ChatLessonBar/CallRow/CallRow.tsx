import { View } from 'react-native';
import { Button, Note, space, t } from '@ab/mobile-kit';
import { enterLesson } from '@/chat/ChatLessonBar/chat-lesson-bar.helpers';
import type { CallRowProps } from './CallRow.types';
import { disabledLabel } from './call-row.helpers';

/**
 * Calls only inside a scheduled lesson (docs/72 Part 7 item 3): the way in inside its window,
 * otherwise a disabled button saying when the next one is; never a direct ringing call.
 */
export function CallRow({ state, clock, studentId }: CallRowProps) {
  if (state.kind === 'loading') return null;
  return (
    <View style={{ gap: space[1], margin: space[2] }}>
      {state.kind === 'enabled' ? (
        <Button label={t.portal.join} onPress={() => enterLesson(studentId, state.lessonId)} />
      ) : (
        <Button
          variant="secondary"
          label={disabledLabel(state, clock)}
          onPress={() => undefined}
          disabled
        />
      )}
      {state.kind === 'disabled' && state.reason === 'before_window' ? (
        <Note>{t.portal.lessonLive.opensNote}</Note>
      ) : null}
    </View>
  );
}
