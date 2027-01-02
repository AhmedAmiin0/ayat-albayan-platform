/** The app's main activity record in `dumpsys activity activities`, or null when no task has it. */
export function keptActivity(dump: string, pkg: string): string | null {
  const record = `${pkg}/.MainActivity`;
  const line = dump.split('\n').find((l) => l.includes('Hist ') && l.includes(record));
  return line?.trim() ?? null;
}

const STEPS = /wm_(?:create|restart|new_intent|on_\w+_called)|am_(?:kill|proc_start|proc_died)/;
const STARTS = /START u0|Running "main"|dev\.expo\.updates|onNewIntent|ExpoUpdates/;

/** The log lines that tell in which order Android handed the app its intents and it loaded. */
export const startLines = (log: string, pkg: string): string[] =>
  log
    .split('\n')
    .filter((l) => (STEPS.test(l) && l.includes(pkg)) || STARTS.test(l))
    .map((l) => l.trim());
