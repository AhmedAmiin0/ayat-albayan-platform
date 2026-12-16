import { View } from 'react-native';
import { Button, ErrorLine, FilterPills, Note, Section, space, t, WarnLine } from '@ab/mobile-kit';
import type { TeacherChatFormProps } from './TeacherChatForm.types';
import { useTeacherChatForm } from './use-teacher-chat-form';

/** The mode, the number for WhatsApp, and Save (settings.write); a teacher never sees a phone. */
export function TeacherChatForm(props: TeacherChatFormProps) {
  const v = useTeacherChatForm(props);
  return (
    <View style={{ gap: space[4] }}>
      <Section title={t.settings.teacherStudentChatMode}>
        <Note>{t.settings.hints.teacherStudentChatMode}</Note>
        <FilterPills
          role="radiogroup"
          wrap
          accessibilityLabel={t.settings.teacherStudentChatMode}
          items={v.modes}
          value={v.draft.mode}
          onChange={v.onMode}
        />
        {v.refNote ? <WarnLine message={v.refNote} /> : null}
      </Section>
      {v.picksNumber ? (
        <Section title={t.settings.teacherChatNumberId}>
          <Note>{t.settings.hints.teacherChatNumberId}</Note>
          <FilterPills
            role="radiogroup"
            wrap
            accessibilityLabel={t.settings.teacherChatNumberId}
            items={v.numbers}
            value={v.draft.number}
            onChange={v.onNumber}
          />
          {v.staleNote ? <WarnLine message={v.staleNote} /> : null}
        </Section>
      ) : null}
      {v.error ? <ErrorLine message={v.error} /> : null}
      {v.saved ? <Note alert>{t.teacherChatAdmin.saved}</Note> : null}
      {v.canWrite ? (
        <Button
          label={v.saving ? t.teacherChatAdmin.saving : t.teacherChatAdmin.save}
          onPress={v.onSave}
          disabled={!v.dirty}
          busy={v.saving}
        />
      ) : (
        <Note>{t.teacherChatAdmin.readOnly}</Note>
      )}
    </View>
  );
}
