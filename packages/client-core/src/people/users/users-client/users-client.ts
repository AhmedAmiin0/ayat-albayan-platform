import type { Call } from '../../../core/http';
import { userCalls } from '../users-api';
import { userKeys } from './user.keys';
import type { UsersClient } from './users-client.types';

/** The users screens' reads (keyed under ['users']) and writes on one api client. */
export function usersClient(call: Call): UsersClient {
  const users = userCalls(call);
  return {
    roleOptionsQuery: {
      queryKey: userKeys.roleOptions(),
      queryFn: () => users.roleOptions(),
      staleTime: 60_000,
    },
    candidatesQuery: (kind, q) => ({
      queryKey: userKeys.candidates(kind, q),
      queryFn: () => users.linkCandidates({ kind, q }),
    }),
    userQuery: (id) => ({ queryKey: userKeys.detail(id), queryFn: () => users.read(id) }),
    createUser: (body) => users.create(body),
    updateUser: ({ id, body }) => users.update(id, body),
    disableUser: ({ id, reason }) => users.disable(id, { reason }),
    enableUser: (id) => users.enable(id),
    resetPassword: ({ id, body }) => users.resetPassword(id, body),
    signOutUser: (id) => users.signOut(id),
    deleteUser: (id) => users.remove(id),
  };
}
