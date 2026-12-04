import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { recordMissing, roleLocked } from '@/users/edit/edit-form';
import { UserEditFields } from '@/users/edit/UserEditFields';
import { UserPhoto } from '@/users/edit/UserPhoto';
import { UserSummary } from '@/users/list/UserSummary';
import { UserActions } from '@/users/panels/UserActions';
import { userErrorText } from '@/users/shared/errors';
import type { UserEditFormProps } from './UserEditForm.types';

/** The editable record, its save button and the stepped actions that open in its place. */
export function UserEditForm({ user, options, canWrite, editor }: UserEditFormProps) {
  const { form, setForm, errors, notice, done, save, submit } = editor;
  return (
    <>
      {notice ? <Note>{notice}</Note> : null}
      <UserPhoto user={user} canWrite={canWrite} />
      <UserSummary user={user} />
      <UserEditFields
        form={form}
        onChange={setForm}
        errors={errors}
        options={options}
        readOnly={!canWrite}
        roleLocked={roleLocked(user)}
      />
      {save.error ? <ErrorLine message={userErrorText(save.error)} /> : null}
      {canWrite ? (
        <Button
          label={t.users.detail.save}
          busy={save.isPending}
          disabled={recordMissing(user, form)}
          onPress={submit}
        />
      ) : (
        <Note>{t.users.detail.readOnly}</Note>
      )}
      {canWrite ? <UserActions user={user} onMode={editor.setMode} onDone={done} /> : null}
    </>
  );
}
