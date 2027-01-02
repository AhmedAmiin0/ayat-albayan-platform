/** The app's main activity record in `dumpsys activity activities`, or null when no task has it. */
export function keptActivity(dump: string, pkg: string): string | null {
  const record = `${pkg}/.MainActivity`;
  const line = dump.split('\n').find((l) => l.includes('Hist ') && l.includes(record));
  return line?.trim() ?? null;
}

const NOT_OURS = /^\S+ \S+ [IDVW]\/(?:Activity|am_|wm_)/;

/** The log without what Android did for other apps: our starts, intents, loader and crashes. */
export const startLines = (log: string, pkg: string): string[] =>
  log
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && (line.includes(pkg) || !NOT_OURS.test(line)));
