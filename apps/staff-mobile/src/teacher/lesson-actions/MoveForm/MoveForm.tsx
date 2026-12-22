import { View } from 'react-native';
import { Button, ErrorLine, Field, space, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { DatePickerField, TimePickerField } from '@/core/ui/form/date-picker';
import type { MoveFormProps } from './MoveForm.types';
import { useMoveForm } from './use-move-form';

/** Her lesson's new day and time on the native pickers (never typed), reason optional. */
export function MoveForm(p: MoveFormProps) {
  const v = useMoveForm(p);
  return (
    <View testID="teacher-move-form" style={{ gap: space[2] }}>
      <Note>{v.hint}</Note>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        <DatePickerField
          label={t.teacherLessonPanel.date}
          day={v.value.date}
          range={{ min: v.floor }}
          onChange={(date) => v.set({ date })}
          note={null}
        />
        <TimePickerField
          label={t.teacherLessonPanel.time}
          time={v.value.time}
          onChange={(time) => v.set({ time })}
        />
      </View>
      <Field
        label={t.teacherLessonPanel.reason}
        value={v.reason}
        onChangeText={v.setReason}
        maxLength={500}
      />
      {v.error ? <ErrorLine message={v.error} /> : null}
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <Button
          label={v.pending ? t.common.saving : t.teacherLessonPanel.submit}
          busy={v.pending}
          disabled={!v.canSave}
          onPress={v.submit}
        />
        <Button label={t.common.cancel} variant="ghost" onPress={p.onClose} />
      </View>
    </View>
  );
}
