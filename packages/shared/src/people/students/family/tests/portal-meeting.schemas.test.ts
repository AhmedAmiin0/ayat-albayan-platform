import { describe, expect, it } from 'vitest';
import { portalMeetingRefSchema } from '../portal-meeting.schemas';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';

describe('portalMeetingRefSchema', () => {
  it('reads a student and a meeting id', () => {
    expect(portalMeetingRefSchema.parse({ studentId: ID, meetingId: ID })).toEqual({
      studentId: ID,
      meetingId: ID,
    });
  });

  it('refuses an id that is not a uuid', () => {
    expect(portalMeetingRefSchema.safeParse({ studentId: 'x', meetingId: ID }).success).toBe(false);
  });
});
