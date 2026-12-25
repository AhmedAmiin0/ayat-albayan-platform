import { useState } from 'react';
import type { ReportActionsProps } from './ReportActions.types';

/** A cancel is final, so its button only opens one confirm step in place. */
export function useReportActions(p: ReportActionsProps) {
  const [asking, setAsking] = useState(false);
  return {
    asking,
    ask: () => setAsking(true),
    keep: () => setAsking(false),
    confirm: () => {
      setAsking(false);
      p.onCancel();
    },
  };
}
