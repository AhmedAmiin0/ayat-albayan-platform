import { foldRows, screenPinned } from './share-rows.helpers';

const none = { video: false, board: false, screen: false };
const QUIET = { offer: null, notice: null, failed: false };

test('the videos on the stage: everything shows, no «more»', () => {
  const rows = foldRows({
    folded: false,
    open: false,
    pinned: false,
    hidden: { ...none, video: true },
  });
  expect(rows).toEqual({ more: false, extra: 'flex', screen: 'flex' });
});

test('folded and closed: the rows hide behind «more»; open: they show', () => {
  const hidden = { ...none, board: true };
  expect(foldRows({ folded: true, open: false, pinned: false, hidden })).toEqual({
    more: true,
    extra: 'none',
    screen: 'none',
  });
  expect(foldRows({ folded: true, open: true, pinned: false, hidden })).toMatchObject({
    extra: 'flex',
    screen: 'flex',
  });
});

test('nothing to reveal: no «more»; a pinned screen share shows while folded', () => {
  expect(foldRows({ folded: true, open: false, pinned: true, hidden: none })).toEqual({
    more: false,
    extra: 'none',
    screen: 'flex',
  });
});

test('pinned: a running share, a line to read, or a failure', () => {
  expect(screenPinned(QUIET)).toBe(false);
  expect(screenPinned({ ...QUIET, offer: 'share' })).toBe(false);
  expect(screenPinned({ ...QUIET, offer: 'stop' })).toBe(true);
  expect(screenPinned({ ...QUIET, notice: 'x' })).toBe(true);
  expect(screenPinned({ ...QUIET, failed: true })).toBe(true);
});
