import { describe, expect, it } from 'vitest';
import { lessonOfRoom, lessonRoomName, meetingRoomName } from './room';

const LESSON = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('lessonOfRoom: the lesson a LiveKit room belongs to', () => {
  it('reads the lesson back from its own room name', () => {
    expect(lessonOfRoom(lessonRoomName(LESSON))).toBe(LESSON);
  });

  it('is null for a meeting room, a bare prefix or anything that is not a lesson id', () => {
    for (const room of [meetingRoomName(LESSON), 'lesson-', 'lesson-42', LESSON, '']) {
      expect(lessonOfRoom(room)).toBeNull();
    }
  });
});
