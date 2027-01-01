import { fillSlots } from '../reports';
import type { StepLines, StepText, StudentSteps } from './group-report.types';

type Steps = Pick<StudentSteps, 'steps' | 'missing' | 'sentCount' | 'notice'>;

/** The row's count, the line after a send ('' before one) and who is named when leaving. */
export function stepLines(s: Steps, { words, separator }: StepText): StepLines {
  const names = (of: readonly string[]) => of.join(separator);
  const after = (left: readonly string[]) => (left.length > 0 ? words.sentLeft : words.allSent);
  return {
    count: fillSlots(words.count, { sent: s.sentCount, total: s.steps.length }),
    notice: s.notice
      ? fillSlots(after(s.notice.left), { name: s.notice.name, left: names(s.notice.left) })
      : '',
    leaving: fillSlots(words.leave.body, { left: names(s.missing.map((m) => m.name)) }),
  };
}
