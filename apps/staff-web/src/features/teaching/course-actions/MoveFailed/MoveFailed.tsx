import { courseMoveErrorCode, hasNoCourse } from '@ab/client-core';
import { Button, FormAlert, t } from '@ab/web-kit';
import type { MoveFailedProps } from './MoveFailed.types';

/** Why the course cannot move, and the way on when no course is left: the student's file. */
export function MoveFailed({ error, listed }: MoveFailedProps) {
  return (
    <div className="grid justify-items-start gap-3">
      <FormAlert>{t.courseActions.errors[courseMoveErrorCode(error)]}</FormAlert>
      {listed && hasNoCourse(error) && (
        <Button type="button" onClick={listed.openFile}>
          {t.genderRule.openFile}
        </Button>
      )}
    </div>
  );
}
