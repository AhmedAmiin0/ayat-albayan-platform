import { useServerNow } from '@ab/client-core';
import { RIYADH_TZ } from '@ab/time';
import { useState } from 'react';
import { useHolds } from '@ab/mobile-kit';
import { startDays } from '@/subscribe';
import { localDate } from '@/core/lib/time/local-date';
import { startFrom } from '@/sales-subscribe/lib/open-package-actions';
import { checkStart, type StartDraft } from '@/sales-subscribe/lib/start-date';
import type { StartCheck } from './SalesSubscribeForm.types';

/** The start day: a subscription starts on an academy (Riyadh) day, whatever the family's zone. */
export function useStartDate() {
  const now = useServerNow();
  // docs/34 b
  const academyToday = localDate(now, RIYADH_TZ);
  const canSet = useHolds('subscriptions.set_start_date');
  const [start, setStart] = useState<StartDraft>({
    day: academyToday,
    alreadyStarted: false,
    past: academyToday,
    usedBefore: 0,
  });
  const [tried, setTried] = useState(false);
  return {
    academyToday,
    canSet,
    start,
    tried,
    setTried,
    days: [...startDays(now, RIYADH_TZ), start.day].sort(),
    patchStart: (patch: Partial<StartDraft>) => setStart((d) => ({ ...d, ...patch })),
    startFrom: canSet ? { onStartFrom: startFrom(setStart) } : {},
    errorOf: (check: StartCheck) => (tried && !check.ok ? check.error : undefined),
    check: (lessonsTotal: number) =>
      checkStart(start, { canSet, today: academyToday, lessonsTotal }),
  };
}
