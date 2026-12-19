import { useReportCrash } from '../use-report-crash';

/** The crash screen's logic: what it caught goes to the app's crash report. */
export function useCrashScreen(error: Error): void {
  useReportCrash(error);
}
