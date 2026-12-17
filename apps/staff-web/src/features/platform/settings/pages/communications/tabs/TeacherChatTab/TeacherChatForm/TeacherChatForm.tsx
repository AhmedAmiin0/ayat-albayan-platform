import { Button, Field, FormAlert, RadioChips, Select, WarnLine, t } from '@ab/web-kit';
import type { TeacherChatFormProps } from './TeacherChatForm.types';
import { useTeacherChatForm } from './use-teacher-chat-form';

/** One save for the mode and the number; WhatsApp waits for the server's ref secret. */
export function TeacherChatForm(props: TeacherChatFormProps) {
  const form = useTeacherChatForm(props);
  return (
    <form className="grid gap-4" onSubmit={form.onSubmit}>
      {props.readOnly && <p className="text-sm text-ink-2">{t.teacherChatAdmin.readOnly}</p>}
      <div className="grid gap-2">
        <RadioChips
          name="teacher-chat-mode"
          legend={t.settings.teacherStudentChatMode}
          options={form.modes}
          value={form.draft.mode}
          onChange={form.onMode}
          disabled={!props.canWrite}
          describedBy={form.hintId}
        />
        <p id={form.hintId} aria-live="polite" className="text-sm text-ink-2">
          {t.teacherChatAdmin.modeHints[form.draft.mode]}
        </p>
        {!props.view.ref_ready && <WarnLine message={t.teacherChatAdmin.refNotReady} />}
        {form.stale && <WarnLine message={t.teacherChatAdmin.staleNumber} />}
      </div>
      {form.picksNumber && (
        <Field label={t.settings.teacherChatNumberId} hint={t.settings.hints.teacherChatNumberId}>
          {(control) => (
            <Select
              {...control}
              value={form.draft.numberId}
              disabled={!props.canWrite}
              onChange={(e) => form.onNumber(e.target.value)}
            >
              {form.numbers.map((n) => (
                <option key={n.value} value={n.value}>
                  {n.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      {form.error && <FormAlert>{form.error}</FormAlert>}
      {props.canWrite && (
        <Button type="submit" className="justify-self-start" disabled={!form.canSave}>
          {form.saving ? t.teacherChatAdmin.saving : t.teacherChatAdmin.save}
        </Button>
      )}
    </form>
  );
}
