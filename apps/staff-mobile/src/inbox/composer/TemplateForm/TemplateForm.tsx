import { ScrollView } from 'react-native';
import { t, Button, Field, ErrorLine } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import { TemplatePreview } from '@/inbox/composer/TemplatePreview';
import { LessonPicker } from './LessonPicker';
import { ParamField } from './ParamField';
import type { TemplateFormProps } from './TemplateForm.types';
import { useTemplateForm } from './use-template-form';

/**
 * One approved template's params (docs/12 H4), each by its name; the lesson picked fills its
 * time, the names and the meeting code. The meeting code when it has a link button, and the live
 * preview.
 */
export function TemplateForm(props: TemplateFormProps) {
  const f = useTemplateForm(props);
  return (
    <ScrollView
      contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
    >
      {f.withLesson ? (
        <LessonPicker items={f.lessonItems} value={f.lessonId} onPick={f.pick} />
      ) : null}
      {f.fields.map((field) => (
        <ParamField
          key={field.slot}
          {...field}
          free={f.free}
          body={props.template.body_ar}
          onChange={(v) => f.set(field.slot, v)}
        />
      ))}
      {f.withButton ? (
        <Field
          ltr
          autoCapitalize="none"
          label={t.inbox.composer.button}
          value={f.params.button ?? ''}
          onChangeText={(v) => f.set('button', v)}
        />
      ) : null}
      <TemplatePreview template={props.template} params={f.sendable} />
      {f.missing ? <ErrorLine message={f.error} /> : null}
      <ButtonRow>
        <Button label={t.inbox.composer.send} onPress={f.send} />
        <Button variant="secondary" label={t.common.back} onPress={props.onBack} />
      </ButtonRow>
    </ScrollView>
  );
}
