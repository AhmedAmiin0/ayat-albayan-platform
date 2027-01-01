import { courseMoveErrorCode, hasNoCourse } from '@ab/client-core';
import { Button, ErrorLine, t } from '@ab/mobile-kit';
import type { MoveFailedProps } from './MoveFailed.types';

/** Why the course cannot move, and the way on when no course is left: the student's file. */
export function MoveFailed({ error, listed }: MoveFailedProps) {
  return (
    <>
      <ErrorLine message={t.courseActions.errors[courseMoveErrorCode(error)]} />
      {listed && hasNoCourse(error) ? (
        <Button label={t.genderRule.openFile} onPress={listed.openFile} />
      ) : null}
    </>
  );
}
