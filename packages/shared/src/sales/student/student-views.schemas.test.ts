import { describe, expect, it } from 'vitest';
import { studentsViewSchema } from './student-views.schemas';

describe('studentsViewSchema', () => {
  it('lets a salesperson see every student or only their own', () => {
    expect(studentsViewSchema.options).toEqual(['all', 'mine']);
  });
  it('rejects any other view', () => {
    expect(studentsViewSchema.safeParse('theirs').success).toBe(false);
  });
});
