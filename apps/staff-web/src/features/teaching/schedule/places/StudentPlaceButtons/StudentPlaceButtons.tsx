import { Button, ButtonRow, t } from '@ab/web-kit';
import type { StudentPlaceButtonsProps } from './StudentPlaceButtons.types';
import { useStudentPlaceButtons } from './use-student-place-buttons';

export function StudentPlaceButtons(props: StudentPlaceButtonsProps) {
  const { canAdd, canRemove } = useStudentPlaceButtons(props);
  if (!canAdd) return null;
  return (
    <ButtonRow>
      <Button type="button" variant="secondary" onClick={() => props.onOpen('add')}>
        {t.lessons.place.add}
      </Button>
      {canRemove && (
        <Button type="button" variant="secondary" onClick={() => props.onOpen('remove')}>
          {t.lessons.place.remove}
        </Button>
      )}
    </ButtonRow>
  );
}
