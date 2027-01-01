/** A job's own lifecycle hooks, as its class wrote them (before @BackgroundJob wrapped them). */
export interface JobHooks {
  /** Its onApplicationBootstrap: the timers start. */
  start: () => unknown;
  /** Its beforeApplicationShutdown, if any: the timers stop, its run in flight is awaited. */
  stop: () => unknown;
}

/** What a job does in one APP_ROLE (docs/09 «Two API copies + one worker»). */
export interface RoleJobs {
  boot: (job: object, hooks: JobHooks, name: string) => unknown;
  shutdown: (job: object, hooks: JobHooks, name: string) => unknown;
  /** A «run now»: `run` here, `elsewhere` (the worker over the network), or nothing. */
  kick: (run: () => unknown, elsewhere: () => unknown, name: string) => unknown;
}
