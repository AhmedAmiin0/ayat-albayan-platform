import type { Teacher } from '@ab/shared';
import { Button, Dialog, t, FormAlert } from '@ab/web-kit';
import { TeacherFormFields } from '@/features/people/teachers/form/TeacherFormFields';
import { TeacherUsernameField } from '@/features/people/teachers/form/TeacherUsernameField';
import { TeacherWorkFields } from '@/features/people/teachers/form/TeacherWorkFields';
import { useTeacherDialog } from './use-teacher-dialog';

interface Props {
  teacher: Teacher | null;
  onClose: () => void;
}
/** Create (teacher = null) or edit a teacher (R-TCH-01); edit also sets the username (docs/30). */
export function TeacherDialog({ teacher, onClose }: Props) {
  const { formId, form, set, username, setUsername, error, save, submit } = useTeacherDialog(
    teacher,
    onClose,
  );

  return (
    <Dialog
      title={teacher ? t.teachers.edit : t.teachers.add}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={save.isPending}>
            {save.isPending ? t.common.saving : t.common.save}
          </Button>
        </>
      }
    >
      <form id={formId} className="flex flex-col gap-6" onSubmit={submit} noValidate>
        <TeacherFormFields form={form} set={set} teacher={teacher} />
        {teacher && (
          <TeacherUsernameField teacher={teacher} value={username} onChange={setUsername} />
        )}
        <TeacherWorkFields form={form} set={set} />
        {error && <FormAlert>{error}</FormAlert>}
      </form>
    </Dialog>
  );
}
