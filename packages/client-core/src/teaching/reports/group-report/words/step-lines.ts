import { counted } from '@ab/core';
import { fillSlots } from '../../v2-text';
import type { Leaving, ReportStep, StudentSteps } from '../group-report.types';
import { namesLine } from './name-list';
import type { LeaveWords, NameForms, StepLines, StepText } from './step-text.types';

type Steps = Pick<StudentSteps, 'steps' | 'missing' | 'sentCount' | 'notice' | 'leaving'>;

const namesOf = (steps: readonly ReportStep[]) => steps.map((s) => s.name);
const sentences = (parts: readonly string[]) => parts.filter(Boolean).join(' ');

/** Whose report was received, until when it can be corrected, and who is missing now. */
function noticeOf(s: Steps, { words, separator, when }: StepText): string {
  if (!s.notice) return '';
  const { name, editUntil } = s.notice;
  const received = editUntil
    ? fillSlots(words.receivedUntil, { name, when: when(new Date(editUntil)) })
    : fillSlots(words.received, { name });
  const settled = s.steps.every((step) => step.state === 'sent');
  const left = namesLine(words.left, namesOf(s.missing), { pair: words.pair, separator });
  return sentences([received, left && `${left}.`, settled ? words.allSent : '']);
}

/** The first sends and the corrections that were refused, each by its own name. */
function failedOf(s: Steps, { words, separator }: StepText): string | null {
  const failed = s.steps.filter((step) => step.state === 'failed');
  const line = (forms: NameForms, sent: boolean) =>
    namesLine(forms, namesOf(failed.filter((step) => step.sent === sent)), {
      pair: words.pair,
      separator,
    });
  return sentences([line(words.failedLine, false), line(words.failedEdit, true)]) || null;
}

/** What staying is called, the first that holds. */
function stayOf({ missing, edited }: Leaving, leave: StepText['words']['leave']): string {
  if (edited.length > 0) return leave.editStay;
  const written = missing.length > 0 && missing.every((s) => s.text !== undefined);
  return written ? leave.failedStay : counted(leave.stay, Math.max(missing.length, 1));
}

/** With a correction not sent, staying means that form; else the report still to be written. */
function leaveOf({ leaving }: Steps, { words, separator }: StepText): LeaveWords {
  const { leave, pair } = words;
  const { missing, edited } = leaving;
  const names = { pair, separator };
  return {
    title: missing.length > 0 ? counted(leave.title, missing.length) : leave.editTitle,
    body: sentences([
      namesLine(leave.body, namesOf(missing), names),
      namesLine(leave.editBody, namesOf(edited), names),
    ]),
    stay: stayOf(leaving, leave),
    leave: leave.leave,
  };
}

/** The row's count, the line after a send, whose send failed and the question on leaving. */
export const stepLines = (s: Steps, text: StepText): StepLines => ({
  count: fillSlots(text.words.count, { sent: s.sentCount, total: s.steps.length }),
  notice: noticeOf(s, text),
  failed: failedOf(s, text),
  leave: leaveOf(s, text),
});
