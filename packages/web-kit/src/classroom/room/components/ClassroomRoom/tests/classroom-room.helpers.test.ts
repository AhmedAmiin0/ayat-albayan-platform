import { afterEach, expect, it, vi } from 'vitest';
import { reloadOr } from '@ab/web-kit/classroom/room/components/ClassroomRoom/classroom-room.helpers';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  { online: true, reloads: 1, rejoins: 0 },
  { online: false, reloads: 0, rejoins: 1 },
])('reloads the page only while online ($online), else rejoins', ({ online, reloads, rejoins }) => {
  const [reload, rejoin] = [vi.fn(), vi.fn()];
  vi.stubGlobal('location', { reload });
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  reloadOr(rejoin)();
  expect(reload).toHaveBeenCalledTimes(reloads);
  expect(rejoin).toHaveBeenCalledTimes(rejoins);
});
