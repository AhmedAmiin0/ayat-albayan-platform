import { useQuery } from '@tanstack/react-query';
import { Dialog, FormAlert, t } from '@ab/web-kit';
import { roleOptionsQuery, userQuery } from '@/features/people/users/api';
import { UserEditor } from '@/features/people/users/edit/UserEditor';

export interface UserDetailDialogProps {
  userId: string;
  canWrite: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}

/** Loads the user and the role options, then hands over to the editor. */
export function UserDetailDialog({ userId, canWrite, onClose, onDone }: UserDetailDialogProps) {
  const user = useQuery(userQuery(userId));
  const options = useQuery(roleOptionsQuery);
  if (user.data && !options.isPending) {
    return (
      <UserEditor
        key={user.data.id}
        user={user.data}
        options={options.data ?? []}
        canWrite={canWrite}
        onClose={onClose}
        onDone={onDone}
      />
    );
  }
  return (
    <Dialog title={t.users.detail.title} onClose={onClose}>
      {user.isError ? <FormAlert>{t.common.error}</FormAlert> : <p className="text-sm text-ink-3">{t.common.loading}</p>}
    </Dialog>
  );
}
