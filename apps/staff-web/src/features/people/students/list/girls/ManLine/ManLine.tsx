import { manLine } from '@ab/client-core';
import { t } from '@ab/web-kit';
import type { ManLineProps } from './ManLine.types';

/** Under a girl's name: the man who teaches her now. */
export function ManLine({ man }: ManLineProps) {
  const line = manLine(man, t.genderRule);
  if (line === undefined) return null;
  return <span className="mt-0.5 block text-xs whitespace-normal text-ink-2">{line}</span>;
}
