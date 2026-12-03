import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { USERS_KEY, usersApi } from '@/features/people/users/api';

export function useUserActions(onDone: (message: string) => void) {
  const queryClient = useQueryClient();
  const enable = useMutation({
    mutationFn: usersApi.enableUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onDone(t.users.toast.enabled);
    },
  });
  const signOut = useMutation({
    mutationFn: usersApi.signOutUser,
    onSuccess: () => onDone(t.users.toast.signedOut),
  });
  return { enable, signOut, failed: enable.error ?? signOut.error };
}
