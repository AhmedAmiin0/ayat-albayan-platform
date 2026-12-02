import { sendGateCalls } from '@ab/client-core';
import { type AcademySettings, GATE_CONFIRM_TEXT, type GateSwitch } from '@ab/settings';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { call } from '@ab/web-kit';
import { CONFIG_QUERY_KEYS } from '@/lib/settings/query-keys';
import type { SettingSwitchOptions } from '@/lib/settings/use-setting-switch';

const gateChange = z.union([
  z.object({ sending: z.boolean() }).transform((c) => ({ sw: 'sending' as const, on: c.sending })),
  z.object({ auto: z.boolean() }).transform((c) => ({ sw: 'auto' as const, on: c.auto })),
  z.object({ cutover: z.boolean() }).transform((c) => ({ sw: 'cutover' as const, on: c.cutover })),
]);

/** One change to the messaging gate: sending, automatic messages, or the CRM cut-over tick. */
export type GateChange = z.input<typeof gateChange>;

const gate = sendGateCalls(call);

/** ON carries the confirmation text (checked by the server), OFF never does. */
function putSwitch(sw: GateSwitch, on: boolean): Promise<AcademySettings> {
  return gate[sw](on ? { on, confirmText: GATE_CONFIRM_TEXT[sw] } : { on });
}

/**
 * The only writers of messaging_enabled, auto_messages_enabled and crm_cutover_done (docs/26 §2f);
 * PATCH /settings does not write them. Each answers the full AcademySettings.
 */
export function sendGateChange(change: GateChange): Promise<AcademySettings> {
  const { sw, on } = gateChange.parse(change);
  return sw === 'cutover' ? gate.cutover({ done: on }) : putSwitch(sw, on);
}

/** useSettingSwitch for the gate routes: the answer replaces ['settings'], then onSaved runs. */
export function useGateSwitch(opts: SettingSwitchOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendGateChange,
    onSuccess: async (next) => {
      queryClient.setQueryData(CONFIG_QUERY_KEYS.settings, next);
      await opts.onSaved?.(next);
    },
  });
}
