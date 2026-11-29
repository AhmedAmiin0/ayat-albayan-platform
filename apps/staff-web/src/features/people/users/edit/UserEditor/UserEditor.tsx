import { Dialog, FormAlert, t } from '@ab/web-kit';
import { DeleteUserDialog } from '@/features/people/users/actions/DeleteUserDialog';
import { DisableDialog } from '@/features/people/users/actions/DisableDialog';
import { recordMissing, roleLocked } from '@/features/people/users/edit/edit-form';
import { userErrorText } from '@/features/people/users/errors';
import { ResetPasswordDialog } from '@/features/people/users/actions/ResetPasswordDialog';
import { UserActions } from '@/features/people/users/actions/UserActions';
import { EditorActions } from '@/features/people/users/edit/EditorActions';
import { UserEditFields } from '@/features/people/users/edit/UserEditFields';
import { UserPhoto } from '@/features/people/users/edit/UserPhoto';
import { TestFlagSwitch } from '@/features/people/test-accounts';
import { UserSummary } from '@/features/people/users/edit/UserSummary';
import type { UserEditorProps } from './UserEditor.types';
import { useUserEditor } from '@/features/people/users/edit/use-user-editor';

/** One user in the side panel: the fields, and (with users.write) save and the account actions. */
export function UserEditor(props: UserEditorProps) {
  const { user, options, canWrite, onClose, onDone } = props;
  const { formId, form, setForm, errors, mode, setMode, save, submit, back } = useUserEditor(props);
  if (mode === 'disable') return <DisableDialog user={user} onBack={back} onDone={onDone} />;
  if (mode === 'reset') return <ResetPasswordDialog user={user} onBack={back} onClose={onClose} />;
  if (mode === 'delete') return <DeleteUserDialog user={user} onBack={back} onDone={onDone} />;
  return (
    <Dialog
      title={t.users.detail.title}
      description={user.full_name}
      onClose={onClose}
      wide
      hint={canWrite ? undefined : t.users.detail.readOnly}
      actions={
        <EditorActions
          formId={formId}
          canWrite={canWrite}
          saving={save.isPending}
          recordMissing={recordMissing(user, form)}
          onClose={onClose}
        />
      }
    >
      <div className="grid gap-4">
        <UserPhoto user={user} canWrite={canWrite} />
        <UserSummary user={user} />
        <TestFlagSwitch target="user" row={user} enabled={canWrite} />
        <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
          <UserEditFields
            form={form}
            onChange={setForm}
            errors={errors}
            options={options}
            readOnly={!canWrite}
            roleLocked={roleLocked(user)}
          />
          {save.error && <FormAlert>{userErrorText(save.error)}</FormAlert>}
        </form>
        {canWrite && <UserActions user={user} onMode={setMode} onDone={onDone} />}
      </div>
    </Dialog>
  );
}
