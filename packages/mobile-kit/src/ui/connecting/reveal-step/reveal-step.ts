import type { RevealState, RevealStep } from './reveal-step.types';

/**
 * What one reveal effect does: `skip` closes a bar never revealed (not measured yet), `wait` holds
 * an open bar until its card is measured, `jump` shows a bar that mounted open at once (a screen
 * pushed mid-outage), and `run` animates the open or the close.
 */
export function revealStep({ open, content, revealed, mountedOpen }: RevealState): RevealStep {
  if (!open) return revealed ? 'run' : 'skip';
  if (content === 0) return 'wait';
  return mountedOpen ? 'jump' : 'run';
}
