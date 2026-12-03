import type { ReactNode } from 'react';
import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { JoinableLesson } from '@/classroom/links/use-join-classroom';
import type { JoinClassroomButtonProps } from './JoinClassroomButton.types';
import { useJoinClassroomButton } from './use-join-classroom-button';

export type { JoinableLesson } from '@/classroom/links/use-join-classroom';

const text = t.classroom;

/** Filled only while live so it never sits beside a filled confirm (docs/07 §6). */
export function JoinClassroomButton(props: JoinClassroomButtonProps) {
  const s = useJoinClassroomButton(props);
  if (!s) return null;
  return (
    <View testID="join-classroom" style={{ gap: 2, alignSelf: 'stretch' }}>
      <Button
        label={s.busy ? text.joining : text.enter}
        accessibilityLabel={text.enter}
        variant={s.live ? 'primary' : 'secondary'}
        busy={s.busy}
        disabled={!s.live}
        onPress={s.join}
      />
      {s.hint ? <Note>{s.hint}</Note> : null}
      {s.error ? <ErrorLine message={s.error} /> : null}
    </View>
  );
}

/** On top while live, under while waiting, so the filled button always leads (docs/07 §6). */
export function JoinAround({ lesson, children }: { lesson: JoinableLesson; children: ReactNode }) {
  return (
    <>
      <JoinClassroomButton lesson={lesson} only="open" />
      {children}
      <JoinClassroomButton lesson={lesson} only="waiting" />
    </>
  );
}
