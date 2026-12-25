import type { AgoraPerson, JoinRole } from '@ab/schedule';

/** A seat as the `people` route lists it: uid 11 has the screen uid 1011. */
export const aPerson = (uid: number, change: Partial<AgoraPerson> = {}): AgoraPerson => ({
  uid,
  screen_uid: uid + 1000,
  identity: `${change.role ?? 'guest'}-${uid}`,
  name: `person ${uid}`,
  role: 'guest' satisfies JoinRole,
  share_allowed: false,
  screen_kind: null,
  ...change,
});
