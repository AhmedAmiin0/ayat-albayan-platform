import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { CredentialPicker } from '@/features/people/users/create/CredentialPicker';
import { CredentialResult } from '@/features/people/users/create/CredentialResult';
import { userErrorText } from '@/features/people/users/errors';
import type { ResetPasswordDialogProps } from './ResetPasswordDialog.types';
import { useResetPasswordDialog } from './use-reset-password-dialog';

/** A generated password is shown once. */
export function ResetPasswordDialog({ user, onBack, onClose }: ResetPasswordDialogProps) {
  const { formId, mode, setMode, password, setPassword, error, issued, reset, submit } =
    useResetPasswordDialog(user);
  if (issued)
    return (
      <CredentialResult
        title={t.users.result.resetTitle}
        credential={issued.credential}
        onClose={onClose}
      />
    );
  return (
    <Dialog
      title={t.users.reset.title}
      description={user.full_name}
      onClose={onBack}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onBack}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={reset.isPending}>
            {t.users.reset.confirm}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <CredentialPicker
          name="reset-credential"
          mode={mode}
          password={password}
          error={error}
          onMode={setMode}
          onPassword={setPassword}
        />
        <p className="text-xs text-pretty text-ink-3">{t.users.reset.hint}</p>
        {reset.error && <FormAlert>{userErrorText(reset.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
