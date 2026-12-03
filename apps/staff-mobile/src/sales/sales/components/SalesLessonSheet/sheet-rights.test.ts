import { isReadOnly, sheetRights } from './sheet-rights';

const input = {
  now: new Date('2026-12-01T10:00:00Z'),
  can: () => true,
  holdsConfirm: true,
  required: true,
};

test('no open lesson offers nothing', () => {
  expect(sheetRights(null, input)).toEqual({ moves: false, cancels: false, confirmable: false });
});

test('a sheet that offers nothing is read-only until a confirm lands', () => {
  const none = { moves: false, cancels: false, confirmable: false };
  expect(isReadOnly(none, false)).toBe(true);
  expect(isReadOnly(none, true)).toBe(false);
});

test('any offer opens the sheet', () => {
  expect(isReadOnly({ moves: true, cancels: false, confirmable: false }, false)).toBe(false);
  expect(isReadOnly({ moves: false, cancels: true, confirmable: false }, false)).toBe(false);
  expect(isReadOnly({ moves: false, cancels: false, confirmable: true }, false)).toBe(false);
});
