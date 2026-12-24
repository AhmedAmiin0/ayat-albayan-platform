import { inRoom } from './room-presence';

test('a moment of «reconnecting» still counts as in the room; a drop or an end does not', () => {
  expect(inRoom('connected')).toBe(true);
  expect(inRoom('reconnecting')).toBe(true);
  const out = ['connecting', 'ended', 'dropped', 'removed', 'duplicate'] as const;
  expect(out.map(inRoom)).toEqual([false, false, false, false, false]);
});
