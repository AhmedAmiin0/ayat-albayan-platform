import { describe, expect, it } from 'vitest';
import { teacherUpdateSchema } from '../../people/schemas/people';

describe('teacher DTO meeting_mode', () => {
  it('accepts the two modes or null (the academy default) and rejects anything else', () => {
    for (const meeting_mode of ['static', 'platform', null]) {
      expect(teacherUpdateSchema.safeParse({ meeting_mode }).success).toBe(true);
    }
    expect(teacherUpdateSchema.safeParse({ meeting_mode: 'zoom' }).success).toBe(false);
    expect(teacherUpdateSchema.safeParse({ meeting_mode: true }).success).toBe(false);
  });
});
