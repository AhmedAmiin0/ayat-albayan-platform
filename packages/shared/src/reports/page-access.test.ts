import { describe, expect, it } from 'vitest';
import { reportAccessViewSchema, reportCodeRequestSchema } from './page-access';

describe('the report page code: the family only', () => {
  it('a code may be asked for the family, never the teacher', () => {
    expect(reportCodeRequestSchema.parse({ to: 'family' })).toEqual({ to: 'family' });
    expect(reportCodeRequestSchema.safeParse({ to: 'teacher' }).success).toBe(false);
  });

  it("the page is never told of a teacher's number, even masked", () => {
    const teacher = { available: true, to: [{ to: 'teacher', masked: '••••02' }] };
    expect(reportAccessViewSchema.safeParse(teacher).success).toBe(false);
  });
});
