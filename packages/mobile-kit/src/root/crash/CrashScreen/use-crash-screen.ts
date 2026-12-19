import { useEffect } from 'react';
import { reportCrash } from '../crash-report.registry';

/** What the crash screen caught goes to the app's crash report once, again only for a new error. */
export function useCrashScreen(error: Error): void {
  useEffect(() => {
    reportCrash(error);
  }, [error]);
}
