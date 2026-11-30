import { useState } from 'react';
import { t } from '@ab/web-kit';
import { reachText } from '@/features/messaging/notification-rules/rule-text';
import { useRules } from '@/features/messaging/notification-rules/rules-context';
import { askFor } from './ask-for';
import type { Asking, LiveSwitchProps, LiveSwitchState } from './LiveSwitch.types';

export function useLiveSwitch({ entry, row }: LiveSwitchProps): LiveSwitchState {
  const api = useRules();
  const [asking, setAsking] = useState<Asking>(null);
  const change = (on: boolean) => {
    const ask = askFor(entry, on);
    if (ask) setAsking(ask);
    else row.setEnabled({ on });
  };
  return {
    name: t.notificationCatalogue.entries[entry.key].name,
    asking,
    failed: row.failure !== null && row.failure !== 'confirmation_required',
    reach: reachText(entry, api.reach),
    change,
    close: () => setAsking(null),
  };
}
