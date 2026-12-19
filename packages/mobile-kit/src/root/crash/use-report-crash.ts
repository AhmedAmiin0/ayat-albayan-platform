import { useEffect } from 'react';
import { reportCrash } from './crash-report.registry';

/** Reports what the crash screen caught once per mount, and again only for a different error. */
export function useReportCrash(error: Error): void {
  useEffect(() => {
    reportCrash(error);
  }, [error]);
}
