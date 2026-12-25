import { refusalsToFit } from './fits';
import { turnKind } from './turn-kind';
import type { Turn, VisitInput, VisitLesson } from './waiting.types';

/** Late joining does not close a visit, and the lesson itself is the one still to come. */
function turnOf({ child, mixedUntilAge, isRuleOn }: VisitInput, lesson: VisitLesson): Turn | null {
  const { group, teacher, isStudentBusy } = lesson;
  const ask = { group, teacher, isStudentBusy, child, mixedUntilAge };
  const refusals = refusalsToFit({ ...ask, nextLessonNo: 1, isNewcomer: false });
  const kind = turnKind({ teacher: teacher.gender, child: child.gender, isRuleOn });
  return refusals.length > 0 || kind === null ? null : { id: lesson.id, kind };
}

const byStart = (a: VisitLesson, b: VisitLesson): number =>
  a.startsAt.getTime() - b.startsAt.getTime();

/**
 * The lessons a child may visit for one she missed, soonest first; the seat's visits count. A
 * family is shown the `offered` ones only: `asked` ones are the office's to choose.
 */
export function visitChoices(input: VisitInput): Turn[] {
  if (input.used >= input.most) return [];
  const { ownGroupId, now, lessons } = input;
  const ahead = lessons.filter((l) => l.groupId !== ownGroupId && l.startsAt > now);
  return ahead.sort(byStart).flatMap((lesson) => turnOf(input, lesson) ?? []);
}
