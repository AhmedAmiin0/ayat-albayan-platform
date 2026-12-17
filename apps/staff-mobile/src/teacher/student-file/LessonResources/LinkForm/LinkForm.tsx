import { View } from 'react-native';
import { Button, ErrorLine, Field, space, t } from '@ab/mobile-kit';
import type { LinkFormProps } from './LinkForm.types';
import { useLinkForm } from './use-link-form';

/** «Add a link»: a title and an https address. */
export function LinkForm(p: LinkFormProps) {
  const v = useLinkForm(p);
  return (
    <View testID="resource-link-form" style={{ gap: space[2] }}>
      <Field
        label={t.teacherLessonPanel.resources.linkTitle}
        value={v.title}
        onChangeText={v.setTitle}
        maxLength={120}
      />
      <Field
        label={t.teacherLessonPanel.resources.linkUrl}
        value={v.url}
        onChangeText={v.setUrl}
        placeholder={t.teacherLessonPanel.resources.linkHint}
        keyboardType="url"
        autoCapitalize="none"
        ltr
      />
      {v.error ? <ErrorLine message={v.error} /> : null}
      <Button
        label={t.teacherLessonPanel.resources.addLink}
        variant="secondary"
        busy={v.pending}
        onPress={v.submit}
      />
    </View>
  );
}
