import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import { LESSON_ID } from './lesson-call.builder';

const LINK = 'https://lesson.example';
const OWN = 'https://own.example';
const ALONE = [{ student: { meeting_link_override: OWN } }];

/** The link a child alone on a lesson of this rule is rung about. */
async function linkUnder(rule: { package: string | null; counted_on: string } | null) {
  const teacher = { profile_id: null, display_name_ar: 'أبرار', meeting_mode: 'static' };
  const data = { id: LESSON_ID, teacher, rule, meeting_link: LINK, lesson_students: ALONE };
  const { db, argsOf } = fakeDb({ lessons: [{ data }] });
  const lesson = await new LessonCallRepo(db).lesson(LESSON_ID);
  return { link: lesson?.meeting_link, select: String(argsOf('lessons', 'select')) };
}

describe('LessonCallRepo.lesson: whose link a child alone on the lesson gets', () => {
  it('in a group it is the group’s link, never the child’s own', async () => {
    const { link, select } = await linkUnder({ package: null, counted_on: 'seat' });
    expect(link).toBe(LINK);
    expect(select).toMatch(/rule:schedule_rules!lessons_rule_id_fkey\([^)]*\bcounted_on\b/);
  });

  it.each([
    ['a rule counted on the package', { package: '8', counted_on: 'package' }],
    ['no rule', null],
  ])('%s: the child’s own link', async (_name, rule) => {
    expect((await linkUnder(rule)).link).toBe(OWN);
  });
});
