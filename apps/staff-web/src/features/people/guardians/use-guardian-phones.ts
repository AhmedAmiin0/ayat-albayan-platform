import { secondPhoneOf, type GuardianDetail } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { STUDENTS_KEY } from '@/features/people/students';
import { GUARDIANS_KEY, removeGuardianPhone } from './api';

export function useGuardianPhones(guardian: GuardianDetail, onDone: (notice: string) => void) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const second = secondPhoneOf(guardian.phones);
  const remove = useMutation({
    mutationFn: removeGuardianPhone,
    onSuccess: async () => {
      // Its chat is a lead chat again (v_threads), so the inbox refetches too.
      for (const queryKey of [GUARDIANS_KEY, STUDENTS_KEY, ['threads']])
        await queryClient.invalidateQueries({ queryKey });
      onDone(t.guardians.phoneRemoved);
    },
  });
  return { confirming, setConfirming, second, remove };
}
