import type { UserDetail, UserRoleOption } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { Dialog, FormAlert, t } from '@ab/web-kit';
import { USERS_KEY, usersApi } from '@/features/people/users/api';
import { DeleteUserDialog } from '@/features/people/users/actions/DeleteUserDialog';
import { DisableDialog } from '@/features/people/users/actions/DisableDialog';
import { editBody, editErrors, initialEditForm, recordMissing, roleLocked, type EditForm } from './edit-form';
import { userErrorText } from '@/features/people/users/errors';
import { ResetPasswordDialog } from '@/features/people/users/actions/ResetPasswordDialog';
import { UserActions } from '@/features/people/users/actions/UserActions';
import type { ActionMode } from '@ab/client-core';
import { EditorActions } from './EditorActions';
import { UserEditFields } from './UserEditFields';
import { UserPhoto } from './UserPhoto';
import { TestFlagSwitch } from '@/features/people/users/test-accounts';
import { UserSummary } from './UserSummary';
import type { FormErrors } from '@/features/people/users/validation';

export interface UserEditorProps {
  user: UserDetail;
  options: readonly UserRoleOption[];
  canWrite: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}

/** One user in the side panel: the fields, and (with users.write) save and the account actions. */
export function UserEditor({ user, options, canWrite, onClose, onDone }: UserEditorProps) {
  const queryClient = useQueryClient();
  const formId = useId();
  const [form, setForm] = useState<EditForm>(() => initialEditForm(user, options));
  const [errors, setErrors] = useState<FormErrors>({});
  const [mode, setMode] = useState<ActionMode | null>(null);
  const save = useMutation({
    mutationFn: usersApi.updateUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onDone(t.users.toast.saved);
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const found = editErrors(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body = editBody(user, form, options);
    if (body) save.mutate({ id: user.id, body });
    else onClose();
  };
  const back = () => setMode(null);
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
