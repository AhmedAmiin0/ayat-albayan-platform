import { createContext, use, useEffect, useEffectEvent } from 'react';
import type { ReportView } from '@ab/shared';

/** Given around each card: starts it again from the last read. */
export const StartAgainContext = createContext<() => void>(() => undefined);

type Read = Pick<ReportView, 'version' | 'form_version'>;

/** A card whose words are all on the server starts again from every newer read; else it stays. */
export function useStartAgain(settled: boolean, { version, form_version }: Read): void {
  const startAgain = useEffectEvent(use(StartAgainContext));
  useEffect(() => {
    if (settled) startAgain();
  }, [settled, version, form_version]);
}
