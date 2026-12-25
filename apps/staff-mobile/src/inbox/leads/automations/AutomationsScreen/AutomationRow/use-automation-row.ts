import { useAutomationWrite } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { useState } from 'react';
import { automationErrorText } from '@/inbox/leads/automations/automation-words';
import { automationWrites } from '@/inbox/leads/automations/automations-api';
import type { AutomationRowProps } from './AutomationRow.types';

const w = t.crm.automations;

/** A self-stop or a never-published one has no switch to flip; off goes at once. */
export function useAutomationRow({ row }: AutomationRowProps) {
  const [asking, setAsking] = useState(false);
  const flip = useAutomationWrite(automationWrites.setState);
  const send = (on: boolean) =>
    flip.mutate({
      id: row.id,
      body: { from: row.state, to: on ? 'on' : 'off', version: row.version },
    });
  return {
    state: row.stop_reason ? w.stopReasons[row.stop_reason] : w.states[row.state],
    open: () => router.push(`/more/automations/${row.id}`),
    switchLabel: w.switchLabel.replace('{name}', row.name),
    on: row.state === 'on',
    locked: row.live_no === null || flip.isPending,
    asking,
    onSwitch: (on: boolean) => (on ? setAsking(true) : send(false)),
    confirmOn: () => {
      setAsking(false);
      send(true);
    },
    cancel: () => setAsking(false),
    busy: flip.isPending,
    error: automationErrorText(flip.error),
  };
}
