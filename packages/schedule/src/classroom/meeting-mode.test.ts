import { describe, expect, it } from 'vitest';
import { heldOnMeet, meetingModeOf, TEACHER_MEETING_MODES, usesPlatform } from './meeting-mode';

const LINK = 'https://meet.google.com/abc-defg-hij';

describe('heldOnMeet', () => {
  it('a platform teacher is never on Meet, even with a link of the lesson', () => {
    expect(heldOnMeet('platform', LINK, false)).toBe(false);
  });

  it('a teacher with no mode follows the academy switch: on means our classroom', () => {
    expect(heldOnMeet(null, LINK, true)).toBe(false);
    expect(heldOnMeet(null, LINK, false)).toBe(true);
  });

  it('a static teacher with a link of the lesson is on Meet', () => {
    expect(heldOnMeet('static', LINK, true)).toBe(true);
  });

  it('a blank or missing link is no Meet lesson (the classroom is the way in)', () => {
    expect(heldOnMeet('static', '   ', false)).toBe(false);
    expect(heldOnMeet('static', null, false)).toBe(false);
  });
});

describe('usesPlatform', () => {
  it('follows the academy switch when the teacher has no mode', () => {
    expect(usesPlatform(null, true)).toBe(true);
    expect(usesPlatform(null, false)).toBe(false);
  });

  it("the teacher's own mode wins over the academy switch", () => {
    expect(usesPlatform('platform', false)).toBe(true);
    expect(usesPlatform('static', true)).toBe(false);
    expect(usesPlatform('platform', true)).toBe(true);
    expect(usesPlatform('static', false)).toBe(false);
  });
});

describe('meetingModeOf', () => {
  it('keeps the two modes and reads anything else as the academy default', () => {
    for (const mode of TEACHER_MEETING_MODES) expect(meetingModeOf(mode)).toBe(mode);
    expect(meetingModeOf(null)).toBeNull();
    expect(meetingModeOf(undefined)).toBeNull();
    expect(meetingModeOf('zoom')).toBeNull();
  });
});
