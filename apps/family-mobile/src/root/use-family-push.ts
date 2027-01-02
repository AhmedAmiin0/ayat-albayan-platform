import { useQuery } from '@tanstack/react-query';
import { registerFamilyPush } from '@/push';
import { familyPushKeys } from './push.keys';

/** docs/50 §6, R-MOB-01: registration never throws; a 403 is ignored; registers on every start. */
export function useFamilyPush(signedIn: boolean): void {
  useQuery({
    queryKey: familyPushKeys.registration,
    queryFn: async () => {
      await registerFamilyPush();
      return true;
    },
    enabled: signedIn,
    staleTime: Infinity,
    retry: false,
    meta: { noPersist: true },
  });
}
