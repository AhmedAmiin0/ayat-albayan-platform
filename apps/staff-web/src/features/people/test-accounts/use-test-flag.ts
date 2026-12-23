import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meQuery } from '@ab/web-kit';
import { userKeys } from '@ab/client-core';
import { studentKeys } from '@/features/people/keys';
import type { TestFlagTarget } from '@ab/client-core';
import { testFlags } from './test-flag.api';

/** The flip of one switch; the family flips with it, so the users and students reads refresh. */
export function useSetTestFlag(target: TestFlagTarget) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: testFlags[target],
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: userKeys.all }),
        client.invalidateQueries({ queryKey: studentKeys.all }),
      ]);
    },
  });
}

/** Only the admin base role sets the flag: the API refuses anyone else, whatever they may write. */
export function useMaySetTestFlag(): boolean {
  return useQuery(meQuery).data?.role === 'admin';
}
