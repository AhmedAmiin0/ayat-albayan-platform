import { pushAllowed, pushOptedOut, setPushOptOut, unregisterPush } from '@ab/mobile-kit';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { registerFamilyPush } from '@/push';

/** The device's own switch, never persisted with the cache (it lives in AsyncStorage). */
const OPT_OUT_KEY = ['push', 'device-opt-out'] as const;
/** What the phone's settings say; read again each time the app comes back to the front. */
const ALLOWED_KEY = ['push', 'phone-allows'] as const;

const APPLY: Record<'on' | 'off', () => Promise<void>> = {
  on: registerFamilyPush,
  off: unregisterPush,
};

/** Remember the choice, then register this device again or take its token off the profile. */
async function switchDevicePush(on: boolean): Promise<void> {
  await setPushOptOut(!on);
  await APPLY[on ? 'on' : 'off']();
}

/** Allowed in the phone's settings meanwhile: it registers now, not at the app's next start. */
async function readAllowed(client: QueryClient): Promise<boolean> {
  const allowed = await pushAllowed();
  if (allowed && client.getQueryData(ALLOWED_KEY) === false) await registerFamilyPush();
  return allowed;
}

/**
 * docs/50 §6: on is undefined until read; off unregisters the token and blocks registration.
 * blocked: switched on here, yet the phone shows none of our notifications.
 */
export function useDevicePush() {
  const client = useQueryClient();
  const meta = { noPersist: true };
  const saved = useQuery({ queryKey: OPT_OUT_KEY, queryFn: pushOptedOut, meta });
  const allowed = useQuery({
    queryKey: ALLOWED_KEY,
    queryFn: () => readAllowed(client),
    retry: false,
    meta,
  });
  const change = useMutation({
    mutationFn: switchDevicePush,
    onSuccess: (_done, on) => {
      client.setQueryData(OPT_OUT_KEY, !on);
      void client.invalidateQueries({ queryKey: ALLOWED_KEY });
    },
  });
  const on = saved.data === undefined ? undefined : !saved.data;
  const blocked = on === true && allowed.data === false;
  return { on, blocked, busy: change.isPending, set: (next: boolean) => change.mutate(next) };
}
