import type { LinkKind, PasswordReset, UserCreate, UserUpdate } from '@ab/shared';
import type { UserCalls } from '../users-api';

type Answer<K extends keyof UserCalls> = ReturnType<UserCalls[K]>;

/** useQuery's options for one users read. */
export interface UserRead<K extends keyof UserCalls> {
  queryKey: unknown[];
  queryFn: () => Answer<K>;
  staleTime?: number;
}

/** The staff users screens' reads and writes, the same in both staff apps. */
export interface UsersClient {
  roleOptionsQuery: UserRead<'roleOptions'>;
  candidatesQuery: (kind: LinkKind, q: string) => UserRead<'linkCandidates'>;
  userQuery: (id: string) => UserRead<'read'>;
  /** The credential in the answer is shown once and never kept in the query cache. */
  createUser: (body: UserCreate) => Answer<'create'>;
  updateUser: (input: { id: string; body: UserUpdate }) => Answer<'update'>;
  disableUser: (input: { id: string; reason?: string }) => Answer<'disable'>;
  enableUser: (id: string) => Answer<'enable'>;
  resetPassword: (input: { id: string; body: PasswordReset }) => Answer<'resetPassword'>;
  signOutUser: (id: string) => Answer<'signOut'>;
  deleteUser: (id: string) => Answer<'remove'>;
}
