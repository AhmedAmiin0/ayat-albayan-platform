import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormAlert, ScrollX, t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions';
import { assignRole, ROLES_KEY, type RoleView, type StaffUserView } from './api';
import { UserRow } from './UserRow';

const P = t.permissions.page;
const TH = 'px-3 py-2 text-start text-xs font-semibold text-ink-3';

/** Assigning a role sets the user's base role too. */
export function UsersList({
  users,
  roles,
}: {
  users: readonly StaffUserView[];
  roles: readonly RoleView[];
}) {
  const queryClient = useQueryClient();
  const assign = useMutation({
    mutationFn: assignRole,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ROLES_KEY }),
  });
  const choices = roles.filter((r) => r.base_role !== 'guardian' && r.base_role !== 'student');
  if (users.length === 0) return <p className="text-sm text-ink-3">{P.empty}</p>;
  return (
    <div className="grid gap-3">
      {assign.isError && <FormAlert>{apiErrorText(assign.error, { ...P.errors })}</FormAlert>}
      <ScrollX label={P.users}>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{P.users}</caption>
          <thead>
            <tr className="border-b border-rule">
              <th className={TH}>{P.name}</th>
              <th className={TH}>{P.role}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                choices={choices}
                pending={assign.isPending}
                onAssign={(roleId) => assign.mutate({ userId: user.id, roleId })}
              />
            ))}
          </tbody>
        </table>
      </ScrollX>
    </div>
  );
}
