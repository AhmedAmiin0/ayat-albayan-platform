import { Button, ButtonRow, FormAlert, RadioChips, t } from '@ab/web-kit';
import { PlaceChoices } from './PlaceChoices';
import type { StudentPlaceFormProps } from './StudentPlaceForm.types';
import { StudentToAdd } from './StudentToAdd';
import { useStudentPlaceForm } from './use-student-place-form';

/** R-SCH-13: one more student on a booked lesson, or one fewer. */
export function StudentPlaceForm(props: StudentPlaceFormProps) {
  const { text, place, leaving, pickLeaving, error } = useStudentPlaceForm(props);
  return (
    <div className="grid gap-5">
      <h3 className="font-display text-h4 font-bold">{text.title}</h3>
      {props.action === 'add' ? (
        <StudentToAdd
          student={place.student}
          onLesson={props.lesson.students}
          onPick={place.pick}
        />
      ) : (
        <RadioChips
          name="place-student"
          legend={t.lessons.place.whoLeaves}
          options={leaving}
          value={place.student?.id ?? null}
          onChange={pickLeaving}
        />
      )}
      {place.student && <PlaceChoices action={props.action} place={place} />}
      {error && <FormAlert>{error}</FormAlert>}
      <ButtonRow>
        <Button
          type="button"
          variant={text.variant}
          disabled={!place.isReady || place.isSaving}
          onClick={place.save}
        >
          {place.isSaving ? t.common.saving : text.submit}
        </Button>
        <Button type="button" variant="secondary" onClick={props.onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </div>
  );
}
