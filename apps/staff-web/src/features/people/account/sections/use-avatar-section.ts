import { useState, type ChangeEvent } from 'react';
import { t } from '@ab/web-kit';
import { removeAvatar, uploadAvatar } from '@/features/people/account/api';
import { avatarFileProblem } from '@/features/people/account/avatar-file';
import { accountMessage } from '@/features/people/account/errors';
import { useAccountSave } from '@/features/people/account/use-account-save';
import { usePickedFile } from '@/features/people/account/use-picked-file';

type Pending = 'upload' | 'remove' | null;

const pendingOf = (upload: boolean, remove: boolean): Pending =>
  (upload && 'upload') || (remove && 'remove') || null;

export function useAvatarSection(onDone: (message: string) => void) {
  const [picked, setPicked] = usePickedFile();
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useAccountSave({
    save: uploadAvatar,
    toast: t.account.toast.avatar,
    onDone,
    onSaved: () => setPicked(null),
  });
  const remove = useAccountSave({
    save: removeAvatar,
    toast: t.account.toast.avatarRemoved,
    onDone,
  });
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = ''; // the same file can be picked again
    if (!chosen) return;
    const code = avatarFileProblem(chosen);
    setProblem(code && accountMessage(code));
    upload.setErrors({});
    remove.setErrors({});
    setPicked(code ? null : chosen);
  };
  const failed = { ...remove.errors, ...upload.errors };
  const error = problem ?? failed.avatar ?? failed.form;
  const pending = pendingOf(upload.pending, remove.pending);
  return { picked, setPicked, upload, remove, pick, error, pending };
}
