import { lessonWhenAt } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { AskedLineProps } from './AskedLine.types';

/** The time the family waits for an answer on, whichever choice is made (docs/81 §5.6). */
export function AskedLine({ at, clock }: AskedLineProps) {
  const when = lessonWhenAt(new Date(at), clock);
  return <p className="text-ink-2">{t.hr.standIn.web.asked.replace('{when}', when)}</p>;
}
