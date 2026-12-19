import { shareOffer } from '../share-offer';
import type { OfferInput } from '../share.types';

const base: OfferInput = {
  enabled: true,
  here: true,
  role: 'teacher',
  on: false,
  allowed: true,
  mine: 'idle',
};
const offer = (over: Partial<OfferInput>) => shareOffer({ ...base, ...over });

test('a leader may always share, and stop while sharing', () => {
  expect(offer({})).toBe('share');
  expect(offer({ on: true })).toBe('stop');
  expect(offer({ role: 'admin' })).toBe('share');
});

test('the family side shares only once granted; a guest may ask, then waits', () => {
  const family = { role: 'guest', allowed: false } as const;
  expect(offer(family)).toBe('request');
  expect(offer({ ...family, mine: 'pending' })).toBe('pending');
  expect(offer({ ...family, mine: 'denied' })).toBe('request');
  expect(offer({ ...family, allowed: true })).toBe('share');
  expect(offer({ role: 'guardian', allowed: true })).toBe('share');
});

test('a guardian cannot send a request (no data on its token), so it waits for a grant', () => {
  expect(offer({ role: 'guardian', allowed: false })).toBeNull();
});

test('nothing with the switch off or on a phone that cannot share (iOS for now)', () => {
  expect(offer({ enabled: false })).toBeNull();
  expect(offer({ here: false })).toBeNull();
  expect(offer({ here: false, on: true })).toBeNull();
});

test('a share still on after a revoke offers stop, so it never hides a live share', () => {
  expect(offer({ role: 'guest', allowed: false, on: true })).toBe('stop');
});
