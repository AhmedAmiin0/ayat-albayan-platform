import type { NotificationEntryView } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { meQueryOptions, notificationRuleCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { notifRuleKeys } from '@/core/lib/keys';
import { z } from 'zod';

const permissionsSchema = z.object({ permissions: z.array(z.unknown()) });

const rules = notificationRuleCalls(call);

/** PATCH /admin/notifications/:key body: new state and, for an essential OFF, the typed word. */
interface RuleToggle {
  key: NotificationEntryView['key'];
  enabled: boolean;
  confirmText?: string;
}

/** One row's switch, then a catalogue refetch: state, blockers and the switch all come from it. */
export function useToggleRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ key, enabled, confirmText }: RuleToggle) =>
      rules.update({
        key,
        body: confirmText === undefined ? { enabled } : { enabled, confirmText },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: notifRuleKeys.all }),
  });
}

/** Raw strings: the key may be newer than this build's Permission list. */
export function holdsIn(me: unknown, permission: string): boolean {
  return permissionsSchema.safeParse(me).data?.permissions.includes(permission) ?? false;
}

/** Strict: false until /auth/me answers, so nothing switches by mistake. */
export function useCanManageNotifications(): boolean {
  const me = useQuery(meQueryOptions(call));
  return holdsIn(me.data, 'notifications.manage');
}
