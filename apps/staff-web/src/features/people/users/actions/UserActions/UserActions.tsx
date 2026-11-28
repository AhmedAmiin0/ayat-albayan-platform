import { Button, FormAlert, t } from '@ab/web-kit';
import { userErrorText } from '@/features/people/users/errors';
import type { UserActionsProps } from './UserActions.types';
import { useUserActions } from './use-user-actions';

/** Account actions (users.write): disable / enable, reset password, sign out everywhere, delete. */
export function UserActions({ user, onMode, onDone }: UserActionsProps) {
  const { enable, signOut, failed } = useUserActions(onDone);
  return (
    <section className="grid gap-3 border-t border-rule pt-4">
      <div className="flex flex-wrap gap-2.5">
        {user.status === 'active' ? (
          <Button type="button" variant="secondary" onClick={() => onMode('disable')}>
            {t.users.actions.disable}
          </Button>
        ) : (
          <Button
            type="button"
            variant="secondary"
            disabled={enable.isPending}
            onClick={() => enable.mutate(user.id)}
          >
            {t.users.actions.enable}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={() => onMode('reset')}>
          {t.users.actions.resetPassword}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate(user.id)}
        >
          {t.users.actions.signOut}
        </Button>
        <Button type="button" variant="danger-quiet" onClick={() => onMode('delete')}>
          {t.users.actions.delete}
        </Button>
      </div>
      <p className="text-xs text-pretty text-ink-3">{t.users.actions.signOutHint}</p>
      {failed && <FormAlert>{userErrorText(failed)}</FormAlert>}
    </section>
  );
}
