/** Where a crash the crash screen caught is sent; the app sets it (crash-report.registry.ts). */
export type CrashReporter = (error: Error) => void;
