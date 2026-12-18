import { type ClockOptions, clockOf } from '@ab/time';
import type { CopyLine } from './multi-copy.types';

const isShared = (line: CopyLine): boolean => line.internal !== true;

/**
 * Several messages as one text, in the order given: «sender · time» (the viewer's zone and
 * clock) over each text, one blank line apart. Internal notes are left out (docs/77 §6).
 */
export function copyMessages(lines: readonly CopyLine[], opts: ClockOptions): string {
  return lines
    .filter(isShared)
    .map((line) => `${line.sender} · ${clockOf(new Date(line.at), opts)}\n${line.text}`)
    .join('\n\n');
}
