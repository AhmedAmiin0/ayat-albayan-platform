import { prepareCard } from '@ab/client-core';
import type { PrepareCardProps } from './PrepareCard.types';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const filled = (line: [string, string | null]): line is [string, string] => Boolean(line[1]);

/** docs/50 §2: empty texts are left out, and nothing to prepare means no card (null). */
export function prepareLines(lessons: PrepareCardProps['lessons']): [string, string][] | null {
  const card = prepareCard(lessons);
  if (!card) return null;
  const lines: [string, string | null][] = [
    [t.portal.homework, card.homework],
    [t.portal.nextPlan, card.nextPlan],
  ];
  return lines.filter(filled);
}
