import type { UserPage } from '@ab/shared';
import type { UsersPageView } from '@/features/people/users/api';

export interface UsersAccountsProps {
  view: UsersPageView;
  onView: (view: UsersPageView) => void;
  list: { data: UserPage | undefined; isError: boolean; refetch: () => unknown };
  onOpen: (userId: string) => void;
}
