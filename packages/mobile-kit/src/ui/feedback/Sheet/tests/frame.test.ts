import { space } from '../../../../theme';
import { hasHalfStop, materialFrameOf, snapPointsOf } from '../sheet-frame';

const PHONE = { width: 400, height: 800 };
const TABLET = { width: 900, height: 1200 };
const PADDING = {
  paddingTop: space[2],
  paddingBottom: space[6],
  paddingHorizontal: space[4],
  gap: space[3],
};

test('only a large sheet stops at half height, and never under Reduce Motion', () => {
  expect(hasHalfStop('large', false)).toBe(true);
  expect(hasHalfStop('large', true)).toBe(false);
  expect(hasHalfStop('fit', false)).toBe(false);
  expect(hasHalfStop('fit', true)).toBe(false);
});

test('the universal sheet reads the same stops as snap points', () => {
  expect(snapPointsOf('fit', false)).toBeUndefined();
  expect(snapPointsOf('fit', true)).toBeUndefined();
  expect(snapPointsOf('large', false)).toEqual(['half', 'full']);
  expect(snapPointsOf('large', true)).toEqual(['full']);
});

test('fit on a phone: the root is as wide as the window and skips the half stop', () => {
  const frame = materialFrameOf('fit', false, PHONE);
  expect(frame.host).toEqual({ position: 'absolute', width: 400 });
  expect(frame.fit).toBe(true);
  expect(frame.skipHalf).toBe(true);
  expect(frame.root).toEqual({ ...PADDING, width: 400, maxHeight: 600 });
});

test("a window wider than Material's sheet: the host and the root stop at 640", () => {
  const frame = materialFrameOf('fit', false, TABLET);
  expect(frame.host).toEqual({ position: 'absolute', width: 640 });
  expect(frame.root).toEqual({ ...PADDING, width: 640, maxHeight: 900 });
});

test('large: the root fills the sheet, which stops at half and then full', () => {
  const frame = materialFrameOf('large', false, PHONE);
  expect(frame.fit).toBe(false);
  expect(frame.skipHalf).toBe(false);
  expect(frame.root).toEqual({ ...PADDING, flexGrow: 1, height: 0 });
});

test('large under Reduce Motion: straight to full', () => {
  expect(materialFrameOf('large', true, PHONE).skipHalf).toBe(true);
});
