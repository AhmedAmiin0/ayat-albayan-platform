import { excusedLine, requestChip } from '@ab/client-core';
import { lessonWhenAt } from '@ab/shared';
import type { Clock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { FamilyLineProps, FamilyLineView } from './FamilyLine.types';

const A = t.portal.actions;

const rejectedText = (decisionNote: string | null): string =>
  [A.rejectedChip, decisionNote && A.decisionNote.replace('{note}', decisionNote)]
    .filter(Boolean)
    .join(' · ');

export function familyLineView(props: FamilyLineProps, clock: Clock): FamilyLineView {
  const { lesson, student } = props;
  const excused = excusedLine(lesson);
  if (excused) return { kind: 'text', text: A[excused] };
  const request = lesson.family?.request;
  const chip = requestChip(lesson);
  if (!request || !chip) return { kind: 'confirmed' };
  if (chip !== 'pendingChip') return { kind: 'text', text: rejectedText(request.decision_note) };
  const at = new Date(request.proposed_starts_at);
  const when = lessonWhenAt(at, { tz: student.tz, ...clock });
  return { kind: 'pending', line: A.requestedLine.replace('{when}', when) };
}
