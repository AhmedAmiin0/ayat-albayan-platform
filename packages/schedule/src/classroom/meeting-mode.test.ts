import { describe, expect, it } from 'vitest';
import { heldOnMeet } from './meeting-mode';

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
