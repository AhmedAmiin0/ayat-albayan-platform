import { describe, expect, it } from 'vitest';
import { childMedia, isRoomQuiet, mostPeople, type RoomStaff, speakOfPlaces } from '..';

const NOW = new Date('2027-01-02T14:10:00Z');
const secondsAgo = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
const INSIDE: RoomStaff = { isInside: true, leftAt: null };
const gone = (seconds: number): RoomStaff => ({ isInside: false, leftAt: secondsAgo(seconds) });
const inside = { maySpeak: false, staff: INSIDE };

describe('the first rules of a room', () => {
  it.each([
    [1, 'open'],
    [6, 'open'],
    [7, 'ask'],
    [30, 'ask'],
  ])('a group of %s places: speaking is %s', (places, speak) => {
    expect(speakOfPlaces(places)).toBe(speak);
  });

  it('a parent may sit beside each child, and four adults besides', () => {
    expect(mostPeople(5)).toBe(14);
    expect(mostPeople(12)).toBe(28);
  });
});

describe('childMedia: what a child may switch on', () => {
  it.each([
    ['open', false, true],
    ['open', true, true],
    ['ask', false, false],
    ['ask', true, true],
  ] as const)('speaking %s, allowed by the teacher %s: %s', (speak, maySpeak, expected) => {
    const media = childMedia({ speak, camera: 'choice' }, { ...inside, maySpeak }, NOW);
    expect(media).toStrictEqual({ microphone: expected, camera: true });
  });

  it.each([
    ['choice', true],
    ['on', true],
    ['off', false],
  ] as const)('camera %s: %s', (camera, expected) => {
    expect(childMedia({ speak: 'open', camera }, inside, NOW).camera).toBe(expected);
  });

  describe.each([
    ['gone for two minutes', gone(120)],
    ['never inside', { isInside: false, leftAt: null }],
  ])('nobody of the academy is there, %s: silent and dark', (_, staff) => {
    it.each([
      ['open', false],
      ['open', true],
      ['ask', false],
      ['ask', true],
    ] as const)('speaking %s, allowed by the teacher %s', (speak, maySpeak) => {
      for (const camera of ['choice', 'on'] as const)
        expect(childMedia({ speak, camera }, { maySpeak, staff }, NOW), camera).toStrictEqual({
          microphone: false,
          camera: false,
        });
    });
  });

  it('one of them comes back: as it was before', () => {
    const child = { maySpeak: true, staff: { isInside: true, leftAt: secondsAgo(600) } };
    const media = childMedia({ speak: 'ask', camera: 'choice' }, child, NOW);
    expect(media).toStrictEqual({ microphone: true, camera: true });
  });
});

describe('isRoomQuiet: two minutes without the teacher or the office', () => {
  it.each([
    [0, false],
    [119, false],
    [120, true],
    [600, true],
  ])('%s seconds after the last of them left: %s', (seconds, expected) => {
    expect(isRoomQuiet(gone(seconds), NOW)).toBe(expected);
  });

  it('is not quiet while one of them is inside, also when another left long ago', () => {
    expect(isRoomQuiet(INSIDE, NOW)).toBe(false);
    expect(isRoomQuiet({ isInside: true, leftAt: secondsAgo(600) }, NOW)).toBe(false);
  });

  it('is quiet when none of them came yet, or the hour of leaving is not known', () => {
    expect(isRoomQuiet({ isInside: false, leftAt: null }, NOW)).toBe(true);
    expect(isRoomQuiet({ isInside: false, leftAt: new Date('none') }, NOW)).toBe(true);
    expect(isRoomQuiet(gone(1), new Date('none'))).toBe(true);
  });
});
