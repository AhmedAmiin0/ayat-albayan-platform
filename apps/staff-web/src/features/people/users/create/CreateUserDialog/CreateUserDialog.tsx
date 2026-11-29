import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { CreateUserFields } from '@/features/people/users/create/CreateUserFields';
import { CredentialResult } from '@/features/people/users/create/CredentialResult';
import { userErrorText } from '@/features/people/users/errors';
import type { CreateUserDialogProps } from './CreateUserDialog.types';
import { useCreateUserDialog } from './use-create-user-dialog';

/** On success the one-time password or link replaces the form. */
export function CreateUserDialog({ onClose, prefill }: CreateUserDialogProps) {
  const { formId, options, form, setForm, errors, issued, create, submit } =
    useCreateUserDialog(prefill);
  if (issued) {
    return (
      <CredentialResult
        title={t.users.result.createdTitle}
        credential={issued.credential}
        onClose={onClose}
      />
    );
  }
  return (
    <Dialog
      title={t.users.create.title}
      onClose={onClose}
      wide
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={create.isPending}>
            {create.isPending ? t.users.create.submitting : t.users.create.submit}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <CreateUserFields
          form={form}
          onChange={setForm}
          errors={errors}
          options={options}
          lockedLink={Boolean(prefill?.linked)}
        />
        {create.error && <FormAlert>{userErrorText(create.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
