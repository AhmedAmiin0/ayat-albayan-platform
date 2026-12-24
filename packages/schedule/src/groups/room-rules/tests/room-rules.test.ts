import { describe, expect, it } from 'vitest';
import { childMedia, isRoomQuiet, mostPeople, speakOfPlaces } from '..';

const NOW = new Date('2027-01-02T14:10:00Z');
const secondsAgo = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
const inside = { maySpeak: false, adultLeftAt: null };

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

  it('no adult inside for two minutes: silent and dark, and back as before when she returns', () => {
    const rules = { speak: 'ask', camera: 'choice' } as const;
    const allowed = { ...inside, maySpeak: true };
    const alone = { ...allowed, adultLeftAt: secondsAgo(120) };
    expect(childMedia(rules, alone, NOW)).toStrictEqual({ microphone: false, camera: false });
    expect(childMedia(rules, allowed, NOW)).toStrictEqual({ microphone: true, camera: true });
  });
});

describe('isRoomQuiet: two minutes without an adult', () => {
  it.each([
    [0, false],
    [119, false],
    [120, true],
    [600, true],
  ])('%s seconds after the last adult left: %s', (seconds, expected) => {
    expect(isRoomQuiet(secondsAgo(seconds), NOW)).toBe(expected);
  });

  it('is not quiet while an adult is inside', () => {
    expect(isRoomQuiet(null, NOW)).toBe(false);
  });
});
