import type { CrashReporter } from './crash-report.port';

let reporter: CrashReporter = () => undefined;

/**
 * The app's crash report (EAS Observe in the phone apps). A render error the crash screen catches
 * never reaches the global error handler, so without this the app never hears of it.
 */
export function reportCrashesWith(report: CrashReporter): void {
  reporter = report;
}

/** Sends what the crash screen caught to the app's crash report; nothing before one is set. */
export const reportCrash: CrashReporter = (error) => reporter(error);
