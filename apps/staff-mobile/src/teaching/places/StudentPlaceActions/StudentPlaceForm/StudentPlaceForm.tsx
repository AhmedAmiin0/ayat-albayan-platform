import { View } from 'react-native';
import { Button, ErrorLine, FilterPills, space, t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { PlaceChoices } from './PlaceChoices';
import type { StudentPlaceFormProps } from './StudentPlaceForm.types';
import { StudentToAdd } from './StudentToAdd';
import { useStudentPlaceForm } from './use-student-place-form';

export function StudentPlaceForm(props: StudentPlaceFormProps) {
  const { text, place, leaving, pickLeaving, error, previewError } = useStudentPlaceForm(props);
  return (
    <View style={{ gap: space[4] }}>
      {props.action === 'add' ? (
        <StudentToAdd
          student={place.student}
          onLesson={props.lesson.students}
          onPick={place.pick}
          isHeld={place.isSaving}
        />
      ) : (
        <View style={{ gap: space[2] }}>
          <SectionLabel>{t.lessons.place.whoLeaves}</SectionLabel>
          <FilterPills
            items={leaving}
            value={place.student?.id ?? null}
            onChange={pickLeaving}
            accessibilityLabel={t.lessons.place.whoLeaves}
            role="radiogroup"
            wrap
          />
        </View>
      )}
      {place.student ? (
        <PlaceChoices action={props.action} place={place} refusal={previewError} />
      ) : null}
      {error ? <ErrorLine message={error} /> : null}
      <Button
        variant={text.variant}
        label={place.isSaving ? t.common.saving : text.submit}
        busy={place.isSaving}
        disabled={!place.isReady}
        onPress={place.save}
      />
    </View>
  );
}
