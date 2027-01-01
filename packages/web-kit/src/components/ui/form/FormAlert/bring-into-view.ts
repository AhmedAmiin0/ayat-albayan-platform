/**
 * Only the body of a dialog scrolls: a line that appears beyond its edge would go unseen, and the
 * next press with it. At module level, so React calls it once per line.
 */
export function bringIntoView(line: HTMLElement | null): void {
  const body = line?.closest('[data-dialog-body]');
  if (!line || !body) return;
  const [shown, seen] = [line.getBoundingClientRect(), body.getBoundingClientRect()];
  body.scrollTop += Math.min(0, shown.top - seen.top) || Math.max(0, shown.bottom - seen.bottom);
}
