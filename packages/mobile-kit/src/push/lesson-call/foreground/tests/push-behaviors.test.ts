import { QUIET_PUSH, SHOWN_PUSH } from '../push-behaviors';

test('a shown push has a banner, a list entry and sound; a quiet one has none', () => {
  expect([SHOWN_PUSH.shouldShowBanner, SHOWN_PUSH.shouldShowList, SHOWN_PUSH.shouldPlaySound])
    .toEqual([true, true, true]);
  expect([QUIET_PUSH.shouldShowBanner, QUIET_PUSH.shouldShowList, QUIET_PUSH.shouldPlaySound])
    .toEqual([false, false, false]);
  expect(SHOWN_PUSH.shouldSetBadge || QUIET_PUSH.shouldSetBadge).toBe(false);
});
