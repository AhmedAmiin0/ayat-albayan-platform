import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { teacherStudentHeadSchema } from '../teacher-student.schemas';

// The head of the student file as staff app builds with the closed schemas read it. Its lesson
// rows are frozen in attendance.installed.test.ts.
const at = z.iso.datetime({ offset: true });
const count = z.int().min(0);
const INSTALLED = z.strictObject({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  status: z.enum([
    'new',
    'trial',
    'pending_subscription',
    'active',
    'pending_renewal',
    'expired',
    'paused',
    'churned',
  ]),
  course: z
    .strictObject({
      starts_on: z.iso.date(),
      stopped_at: at.nullable(),
      ended_at: at.nullable(),
      projected_end_at: at.nullable(),
      lessons_total: count,
      lessons_used: count,
      lessons_remaining: count,
    })
    .nullable(),
  upcoming: z.array(z.unknown()),
});

const answer = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'AB-0001',
  name: 'طالب',
  status: 'active',
  course: {
    starts_on: '2026-10-01',
    stopped_at: null,
    ended_at: null,
    projected_end_at: '2026-12-01T10:00:00.000Z',
    lessons_total: 8,
    lessons_used: 3,
    lessons_remaining: 5,
  },
  upcoming: [],
};

describe('the student file head between an api and an app of different age', () => {
  it('an installed app reads what the api sends today', () => {
    expect(INSTALLED.parse(teacherStudentHeadSchema.parse(answer))).toEqual(answer);
  });

  it('reads an answer that has grown', () => {
    expect(teacherStudentHeadSchema.parse(grownAnswer(answer))).toEqual(answer);
  });
});
