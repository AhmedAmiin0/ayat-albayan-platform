import { View } from 'react-native';
import { Button, ButtonRow, Note, RescheduleFrame, space, t } from '@ab/mobile-kit';
import type { StudentPlaceActionsProps } from './StudentPlaceActions.types';
import { StudentPlaceForm } from './StudentPlaceForm';
import { useStudentPlaceActions } from './use-student-place-actions';

/** R-SCH-13: the buttons under a lesson, and the sheet they open over it. */
export function StudentPlaceActions(props: StudentPlaceActionsProps) {
  const a = useStudentPlaceActions(props);
  return (
    <View style={{ gap: space[2] }}>
      {a.canAdd ? (
        <ButtonRow>
          <Button variant="secondary" label={t.lessons.place.add} onPress={() => a.open('add')} />
          {a.canRemove ? (
            <Button
              variant="secondary"
              label={t.lessons.place.remove}
              onPress={() => a.open('remove')}
            />
          ) : null}
        </ButtonRow>
      ) : null}
      {a.notice ? <Note alert>{a.notice}</Note> : null}
      <RescheduleFrame
        open={a.action !== null}
        title={a.action ? t.lessons.place[a.action] : ''}
        onClose={a.close}
      >
        {a.action ? (
          <StudentPlaceForm lesson={props.lesson} action={a.action} onDone={a.done} />
        ) : null}
      </RescheduleFrame>
    </View>
  );
}
